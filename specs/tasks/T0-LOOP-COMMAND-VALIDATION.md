---
id: T0-LOOP-COMMAND-VALIDATION
title: "A surface test fails when an aidlc-loop skill file names an `aidlc` command path that the CLI help does not list (issue 1290)"
status: todo
branch: T0-LOOP-COMMAND-VALIDATION
worktree: D:\wt\AIDLC\T0-LOOP-COMMAND-VALIDATION
allow_paths:
  - tests/surface/templates.test.ts
  - specs/tasks/T0-LOOP-COMMAND-VALIDATION.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The check shall pair the backticks of both copies of the five aidlc-loop skill files in order, each pair one code span. It shall read each span that starts with `aidlc` and white space, each run of white space read as one space.
  - R2. The check shall read the words after `aidlc` as command names, aliases included, against the `Commands:` list of the CLI help, until it reaches a command whose help lists none.
  - R3. WHEN a word read as a command name is not in that list, the check shall fail and name the file, the span and the words through that word.
  - R4. The check shall take the registered command names only from the help that `runCliInProcess` returns, never from a list written in the test.
  - R5. The check shall accept no line that holds two backticks in a row (S1), a backslash before a backtick (S2), or `~~~`, a tab or four spaces in a row (S3).
  - R6. The check shall accept no line whose first text after white space and list markers is `>`, or `<` and then `!`, `?`, `/` or a tag name that white space, `>`, `/` or the line end follows (S4).
  - R7. The check shall accept no `]:` anywhere in the file. Outside code spans, it shall accept no `](`, `://` or `www.`, and a `<` only when letters, digits, `_`, `-` or spaces and then `>` follow it before the line end or a backtick (S5).
  - R8. The check shall accept no code span that starts or ends with white space (S6), or that is still open at a block start, at the end of a heading line or at the end of the file (S7).
  - R9. The check shall reject backticks on the line before a delimiter row, on that row and on subsequent lines before a table end (S8).
  - R10. WHEN a skill file breaks a rule of R5 to R9, the check shall fail, name the file, the line and the rule, and read no span of that file.
acceptance:
  - 1. `tests/surface/templates.test.ts`, test `T0-LOOP-COMMAND-VALIDATION acceptance 1`: each of the ten files is in the supported subset and names at least one span, and every span is registered. [R1] [R2] [R3] [R5] [R6] [R7] [R8] [R9] [dod arm 2]
  - 2. The same file's test `T0-LOOP-COMMAND-VALIDATION acceptance 2` gets the results of the Test cases section. RED with the stand-ins of the RED section: both tests fail at their first assertion. RED of the amendment: on fa0ecaba with the opener scan kept, the subset cases fail acceptance 2 at the first of them. [R1] [R2] [R3] [R5] [R6] [R7] [R8] [R9] [R10] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants section, applied alone, fails the test it names. [R1] [R2] [R3] [R5] [R6] [R7] [R8] [R9] [R10]
  - 4. Reviewer-verified against the diff: the check meets R4. [R4]
  - 5. Every other test of `templates.test.ts` passes with no line changed. [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
  - 7. Reviewer-verified against the diff: the subset reader replaces the opener scan of `aidlcSpans` on fa0ecaba and its cases for R3 decisions 1 to 4. The Test cases keep a subset case for each construct those decisions named. `commandsOf` and `unregistered` stay unchanged. Keep every existing assertion whose input is in the supported subset. [R1] [R10]
depends_on: [T0-LOOP-COMMAND-GUIDANCE]
budget: 80
tdd: true
sweep: "On 1b801d03 the five files hold 32 `aidlc` spans per copy, the guidance card's change included: SKILL.md 8, arc.md 6, card-loop.md 11, migrate.md 2, release.md 5. Each one's command path is registered; `aidlc card ship` is the scaffold phase command (src/cli/main.ts:1080). The only alias is `ops|op` (main.ts:1644). No command is hidden. tests/surface/card-phase-doc.test.ts:75 reads a commander `Commands:` list the same way. commander 14.0.3 wraps help at 80 columns when stdout is not a TTY, which `runCliInProcess` sets. On 0394151c the ten files are in the supported subset: the prototype reader reads 33 `aidlc` spans per copy (arc.md 7), the same spans as the opener scan of fa0ecaba. Five spans per copy cross a line break and none crosses a block start. Outside code spans `<` occurs only as `<card id>` (SKILL.md:6) and `<n>` (card-loop.md:74). release.md:4 starts with `<package|staging|production>` inside a span. No line from the line before a delimiter row to the table end holds a backtick."
forbid: [network]
non_goals:
  - "the options of a command: `tests/surface/command-lines.test.ts` (T1-SWEEP-FLAGS-2) checks the options it names; this check stops at the first leaf command"
  - "command text outside a code span, or a span that does not start with `aidlc ` (`card next`, `npx aidlc`): not read"
  - "Markdown outside the supported subset (fences, indented code, block quotes, HTML, links, autolinks, a span with a backtick in it or with padding): the check fails on it (R10); no Markdown parser or other dependency is added"
  - "a change to a skill file: the ten files are in the supported subset (sweep)"
  - "a global option before the command, such as `aidlc --json next`: read as a command name, so the check fails on it; no skill file has one"
  - "other files that name commands (CLAUDE.md, docs, agents, the plan guide): T0-PLAN-PROJECT-GUIDANCE checks the plan guide's `cards project` example"
  - "a changelog fragment: the card changes a test only, not the behaviour of aidlc"
hygiene: "Issue 1290. Prototype on the T0-LOOP-COMMAND-GUIDANCE prototype over 1b801d03: 41 changed lines outside the card file, all in templates.test.ts. Budget 50. RED, Windows, Node 22.23.1: 2 of 2 tests fail at their first assertion (red-2.txt). GREEN: 2 of 2 pass, in 467 ms and 14 ms (green-2.txt). The mutant sweep ran with a scratch AIDLC_STATE_DIR, which stayed empty. Lessons checked (docs/LESSONS.md, ten newest): T0-SHIP-LOCAL-REMOTE-FIXTURE (the stand-ins make RED reach the assertions). Amendment prototype on fa0ecaba: 73 changed lines of templates.test.ts against base 9bd6e8b4; budget 80. The DoD passes with 105 tests, and each of 38 mutants fails acceptance 2 (proto-dod.txt, proto-mutants.txt)."
doc_sync: "none: no loop behaviour changes."
---

# T0-LOOP-COMMAND-VALIDATION

Issue: 1290

## Deliverable
`tests/surface/templates.test.ts` fails when an aidlc-loop skill file names an `aidlc` command path that the CLI does not register. It reads the registered commands from the CLI's own help. It also fails, naming the file, the line and the rule, when a skill file uses Markdown outside the supported subset.

## Decision
The owner re-sent the standing delegation on 2026-12-20. Under it, the orchestrator takes Codex's solution of each new issue as the decision (`_local/orch-2026-12-19/solutions/RULES.md`, `RULES-NEW.md`). Codex's solution, section "#1290" of `solutions/answer-A5.txt`, is the decision: class READY, two cards in order. This card is the second, the command validation. The solution sets the design: read the help through `tests/infra/cli-inprocess.ts`, walk the groups, read aliases, and stop at leaf arguments. It forbids a handwritten command list. `aidlc card ship` passes this check; T0-LOOP-COMMAND-GUIDANCE keeps it out of the skill text. Codex agreed this card in round 1 (`answer-2-1.txt`).

## Design
`aidlcSpans(file, text)` holds the file to the supported subset and returns each code span that starts with `aidlc `, its white space collapsed. `commandsOf(words)` runs `aidlc <words> --help` in process and returns the first word of each entry line of the `Commands:` list, split at `|`. An entry line starts with exactly two spaces; a wrapped description line starts with more. The results are cached by path. `unregistered(span)` walks the words after `aidlc`. It returns `undefined` at the first command whose help lists no commands. It returns the words through the first one that is not listed. Every help call names a path of listed commands, so no call runs an action.

Supported subset. A file is in it when it breaks none of the rules S1 to S8 of R5 to R9. The terms of those rules:
- A list marker is `-`, `*` or `+`, or digits and then `.` or `)`.
- A block start is a blank line, a list item, a heading line or a break line.
- A list item is a line whose first text after white space is a list marker and then white space or the line end.
- A heading line starts with `#` after optional white space and zero or more list markers, each followed by white space.
- A break line holds only `-`, `*`, `_`, `=` and white space.
- A delimiter row contains only spaces, `|`, `-` and `:` and contains at least one `-`.
- A table end is an empty line, a line of only spaces, or a line starting in column one with `- ` or `1. ` followed by a non-space character.
- A line ends at LF, CRLF, CR or the file end. CRLF counts as one line ending.

In a file in the subset, every backtick is a one-backtick run, and no fence, indented code, block quote, HTML, link destination or autolink holds one. A code span closes before any line that can end its paragraph, and no table cell holds one. So the in-order pairs are the code spans that CommonMark 0.31.2 reads, GFM tables included. The rules are line patterns over the file text; the check reads no parse tree.

The check reads the file line by line and stops at the first break. It names `<file>:<line>: S<n>`. The line of S6 and S7 is the line where the span opens.

## Test cases
Acceptance 2:
- `aidlc op` and `intent` across a line break and an indent, beside `aidlc.ops.json`, a bare `aidlc` and `git status`: one span, `aidlc op intent`.
- The standalone span `` `aidlc\nnext` `` returns `aidlc next`.
- A table whose table end is a bullet item with a span, a blank line, then a table whose table end is a blank line, then a span: `aidlc next`, `aidlc doctor`.
- A list item with two spans, one across a line break; `F<n>` and `[x]` outside spans; a blank line; a heading span; a table with a line after its delimiter row; an ordered item whose span continues onto a line that starts with `<a|b>`. The spans: `aidlc next`, `aidlc review r3`, `aidlc doctor`, `aidlc goal <a|b>`.
- Outside the subset, each fails at the line and rule given and returns no span:
  - S1: a backtick fence after a span (R3 decision 1), line 2; ``` ``echo `aidlc doctors` `` ``` (R3 decision 4).
  - S2: an escaped backtick after a span and a blank line (R3 decision 3), line 3.
  - S3: `~~~` before a span (R3 decisions 2 and 4); four spaces; a tab.
  - S4: `>`; `- <div>`; `<a b="...">`; `<!--`; `<?x`; `</p>`; `<br/>`; `<p` at the line end; `` a\r> `aidlc doctors` `` on line 2.
  - S5: `[a](b...)`; `[a]: b`; `http://x`; `www.x`; `a <b="...">`; `` [x `a]: /u\nb`aidlc doctors`c` `` and `` [x `aidlc doctors ]: /u\nx` ``, line 1.
  - S6: a span that starts with a space; one that ends with a space.
  - S7, at the line where the span opens: a stray backtick before a blank line (R3 decision 3), line 3; a span open at a bullet item, at an ordered item, at a heading line, at the break line `***`; a span open at a heading line's end; `` - # `aidlc\n  doctors` `` and `` - # `x\n  y`aidlc doctors`z` ``, line 1; a span open at the file end.
  - S8: a span in the line before a delimiter row; in a row that starts with `|`; in a line after the rows; `` | h |\n|---|\n#x `aidlc\ndoctors` `` and `` | h |\n:---:\n`aidlc\ndoctors` ``, line 3.
- Registered: `aidlc op intent` (alias), `aidlc card ship <id>`, `aidlc next --goal <id>` (options after a leaf), `aidlc review r3 status` (a command name after a leaf).
- Not registered: `aidlc task-loop <id>` gives `task-loop`; `aidlc card launch <id>` gives `card launch`; `aidlc directive` gives `directive`. `directive` begins a wrapped description line of the top-level help. IF the `run` description changes so that no line begins with `directive`, THEN BUILD picks another such word and reruns V7.

## RED
The five files name no unregistered command on the guidance card's base, so the real check passes there. The RED commit holds both tests and two stand-ins: `aidlcSpans` returns `[]`, and `unregistered` returns `undefined`. Acceptance 1 then fails at its first assertion, a file with no span. Acceptance 2 fails at its first assertion, the wrapped span. BUILD replaces the stand-ins with the check.

RED of the amendment: the subset cases of acceptance 2 are added on fa0ecaba. The opener scan stays and takes the file name as an unused first parameter. It reads spans in the subset cases and throws nothing, so acceptance 2 fails at the first of them. The repair then replaces the opener scan with the subset reader.

## Mutants
| Id | Change, applied alone | Fails |
|---|---|---|
| V1 | white space not collapsed | acceptance 1, 2 |
| V2 | a span starting `aidlc` without the space counts | acceptance 2 |
| V3 | an alias entry not split at its pipe | acceptance 1, 2 |
| V4 | no stop at a leaf command | acceptance 1, 2 |
| V5 | an unlisted word returns `undefined` | acceptance 2 |
| V6 | only the first word is checked | acceptance 2 |
| V7 | any indented line counts as an entry | acceptance 2 |
| V8 | the whole help counts, not the `Commands:` list | acceptance 1, 2 |
| V9 | template migrate.md names `aidlc migrate check` | acceptance 1 |
| V10 | live SKILL.md names `aidlc doctors` | acceptance 1 |
| V11 | S1 removed | acceptance 2 |
| V12 | S2 removed | acceptance 2 |
| V13 | one form of S3 removed: `~~~`, the tab, four spaces | acceptance 2 |
| V14 | one form of S4 removed: `>`; `<` with `!`, `?` or `/`; the tag name end, whole or only its `/` or line end; the list markers before the text | acceptance 2 |
| V15 | one form of S5 removed: `](`, `]:`, `://`, `www.`, `<`; or `]:` checked only outside code spans | acceptance 2 |
| V16 | S6 at the span start, or at its end | acceptance 2 |
| V17 | one block start removed: blank line, bullet item, ordered item, heading line, break line | acceptance 2 |
| V18 | S7 at a heading line's end, or at the file end, or list markers ignored before a heading | acceptance 2 |
| V19 | S8 removed; or the table without the line before its delimiter row, or without the lines after it; or one table end removed: blank line, `- `, `1. `; or a pipe required in the delimiter row, or any block start ends the table | acceptance 2 |
| V20 | CR alone does not end a line | acceptance 2 |

## Size estimate
The card PR, run records included, stays within 130 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The amendment prototype changes 73 lines outside this file, and the run records on fa0ecaba hold 44 lines. So the PR is about 120 lines. IF the card PR exceeds 130 changed lines, run records included, THEN the lane stops before ship and reports.

## Amendments
- 2026-12-21, the owner in session (applied by the orchestrator), after R3 decision 4 and before R3 decision 5, on the owner's ruling of 2026-12-21 ("Approve option 2. Amend T0-LOOP-COMMAND-VALIDATION to define and enforce supported Markdown syntax, then continue the card and rerun R3"; Codex answer A22). All four decisions blocked on F1 (class: markdown-span-desynchronization). Decisions 1 to 3 found text that hid a later span. Decision 4 found that the repair read spans inside fences, after escaped openers and inside larger spans. Codex agreed the amendment in round 3 (`_local/orch-2026-12-19/issue-1290-amend/answer-3.txt`). Changed: R1; new R5 to R10 (rules S1 to S8 and the failure); acceptance 1 to 3; new acceptance 7; a non-goal on Markdown outside the subset and one on skill file changes; budget 50 to 80; the sweep, hygiene, Deliverable, Design, Test cases, RED, Mutants and Size estimate (cap 99 to 130).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/templates.test.ts
```
- Expected exit code: 0
- Assertion: acceptance 1 and 2 pass, every other test of the file passes unchanged, and the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1290/`, Windows 11, Node 22.23.1: `red-2.txt`, `green-2.txt`, `dod-2.txt`, `mutants-2.txt` (script `s/mutants-2.sh`), `validate-2.txt`, prototype `proto-2.diff` on top of `proto-1.diff`, Codex round answers `answer-2-<n>.txt`. Amendment, in `_local/orch-2026-12-19/issue-1290-amend/`: prototype `proto.diff` on fa0ecaba, `proto-dod.txt`, `proto-mutants.txt`, `validate.txt`, Codex round answers `answer-<n>.txt`.

## PR summary
### What
`tests/surface/templates.test.ts` fails when an aidlc-loop skill file names an `aidlc` command path that the CLI does not register. Example: a span `aidlc task-loop <id>` fails with `task-loop`. It also fails with `<file>:<line>: S<n>` on Markdown outside the supported subset.
### Why / Intent
Issue 1290: the skill named `task-loop`, and no test caught it. A handwritten command list would drift from the CLI. A Markdown parser was not added; the owner chose a fixed subset after four R3 decisions.
### How / Behaviour
How it works: `aidlcSpans` checks each line against rules S1 to S8, then pairs the backticks in order. `commandsOf` reads the `Commands:` list of `aidlc <words> --help` in process. `unregistered` walks the words to the first leaf command.
### System impact
CLI/API/state compatibility: Not applicable: a test changes, and no command, option or record.
Performance and resource lifetime: one in-process help call for each command path, cached; no process starts.
Concurrency and locking: Not applicable: each help call runs in the test process and writes no state.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: Not applicable: the test reads repository files only.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
Acceptance 1 checks the ten skill files. Acceptance 2 checks the card's test cases, each subset rule included.
Failure cases: each of 47 mutant forms, V1 to V20, applied alone fails a named test.
Evidence and verification limits: the DoD ran on Windows with Node 22. CI runs the full suite and the build.
### Risk
Low: test only. A skill file edit must stay in the subset and name registered commands.
Failure and detection: acceptance 1 names the file and the span, or the file, the line and the rule.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-LOOP-COMMAND-VALIDATION, goal g-20261220180938-55ed2f, issue 1290.
### Docs
Not applicable: no loop behaviour changes, so no changelog fragment (non_goals).

## Attempt evidence
RED of the amendment on 3b640eb5: acceptance 2 fails at its first subset case (`Missing expected exception`, expected `t:2: S1`). GREEN on 8ff6d5fb. R3 decision 5 found that S5 accepted an empty `<>`: RED 0776f497, fix bcff3c40. Evidence: `_local/lanes/T0-LOOP-COMMAND-VALIDATION/red5.txt`, `red6.txt`, `green6.txt`, `mutants6.txt` (script `mutants6.sh`).

| Item | Proof | Result |
|---|---|---|
| 1 | `templates.test.ts` acceptance 1 | pass |
| 2 | acceptance 2; RED 5f2d68cb, 3b640eb5 and 0776f497 | pass |
| 3 | `mutants6.txt`: V1 to V20, 47 forms, each alone | each fails the named test |
| 4 | names come only from `runCliInProcess` help | R3 |
| 5 | the other 104 tests, no line changed | pass |
| 6 | `npm run typecheck`, `check:tree` included | pass |
| 7 | the diff: opener scan gone, `commandsOf` and `unregistered` unchanged | R3 |

Guard sweep: each guard of the subset reader is a mutant form of V11 to V20; each fails acceptance 2. Equivalent: the help status assertion (every call names listed commands) and the cache (speed only).
