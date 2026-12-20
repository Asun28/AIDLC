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
  - R1. The check shall read each inline code span that starts with `aidlc ` in both copies of the five aidlc-loop skill files, each run of white space read as one space.
  - R2. The check shall read the words after `aidlc` as command names, aliases included, against the `Commands:` list of the CLI help, until it reaches a command whose help lists none.
  - R3. WHEN a word read as a command name is not in that list, the check shall fail and name the file, the span and the words through that word.
  - R4. The check shall take the registered command names only from the help that `runCliInProcess` returns, never from a list written in the test.
acceptance:
  - 1. `tests/surface/templates.test.ts`, test `T0-LOOP-COMMAND-VALIDATION acceptance 1`: each of the ten files names at least one span, and every span is registered. [R1] [R2] [R3] [dod arm 2]
  - 2. The same file's test `T0-LOOP-COMMAND-VALIDATION acceptance 2` gets the results of the Test cases section. RED with the stand-ins of the RED section: both tests fail at their first assertion. [R1] [R2] [R3] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants section, applied alone, fails the test it names. [R1] [R2] [R3]
  - 4. Reviewer-verified against the diff: the check meets R4. [R4]
  - 5. Every other test of `templates.test.ts` passes with no line changed. [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-LOOP-COMMAND-GUIDANCE]
budget: 50
tdd: true
sweep: "On 1b801d03 the five files hold 32 `aidlc` spans per copy, the guidance card's change included: SKILL.md 8, arc.md 6, card-loop.md 11, migrate.md 2, release.md 5. Each one's command path is registered; `aidlc card ship` is the scaffold phase command (src/cli/main.ts:1080). The only alias is `ops|op` (main.ts:1644). No command is hidden. tests/surface/card-phase-doc.test.ts:75 reads a commander `Commands:` list the same way. commander 14.0.3 wraps help at 80 columns when stdout is not a TTY, which `runCliInProcess` sets."
forbid: [network]
non_goals:
  - "the options of a command: `tests/surface/command-lines.test.ts` (T1-SWEEP-FLAGS-2) checks the options it names; this check stops at the first leaf command"
  - "command text outside a code span, or a span that does not start with `aidlc ` (`card next`, `npx aidlc`): not read"
  - "a global option before the command, such as `aidlc --json next`: read as a command name, so the check fails on it; no skill file has one"
  - "other files that name commands (CLAUDE.md, docs, agents, the plan guide): T0-PLAN-PROJECT-GUIDANCE checks the plan guide's `cards project` example"
  - "a changelog fragment: the card changes a test only, not the behaviour of aidlc"
hygiene: "Issue 1290. Prototype on the T0-LOOP-COMMAND-GUIDANCE prototype over 1b801d03: 41 changed lines outside the card file, all in templates.test.ts. Budget 50. RED, Windows, Node 22.23.1: 2 of 2 tests fail at their first assertion (red-2.txt). GREEN: 2 of 2 pass, in 467 ms and 14 ms (green-2.txt). The mutant sweep ran with a scratch AIDLC_STATE_DIR, which stayed empty. Lessons checked (docs/LESSONS.md, ten newest): T0-SHIP-LOCAL-REMOTE-FIXTURE (the stand-ins make RED reach the assertions)."
doc_sync: "none: no loop behaviour changes."
---

# T0-LOOP-COMMAND-VALIDATION

Issue: 1290

## Deliverable
`tests/surface/templates.test.ts` fails when an aidlc-loop skill file names an `aidlc` command path that the CLI does not register. It reads the registered commands from the CLI's own help.

## Decision
The owner re-sent the standing delegation on 2026-12-20. Under it, the orchestrator takes Codex's solution of each new issue as the decision (`_local/orch-2026-12-19/solutions/RULES.md`, `RULES-NEW.md`). Codex's solution, section "#1290" of `solutions/answer-A5.txt`, is the decision: class READY, two cards in order. This card is the second, the command validation. The solution sets the design: read the help through `tests/infra/cli-inprocess.ts`, walk the groups, read aliases, and stop at leaf arguments. It forbids a handwritten command list. `aidlc card ship` passes this check; T0-LOOP-COMMAND-GUIDANCE keeps it out of the skill text. Codex agreed this card in round 1 (`answer-2-1.txt`).

## Design
`aidlcSpans` returns each code span that starts with `aidlc `, its white space collapsed. `commandsOf(words)` runs `aidlc <words> --help` in process and returns the first word of each entry line of the `Commands:` list, split at `|`. An entry line starts with exactly two spaces; a wrapped description line starts with more. The results are cached by path. `unregistered(span)` walks the words after `aidlc`. It returns `undefined` at the first command whose help lists no commands. It returns the words through the first one that is not listed. Every help call names a path of listed commands, so no call runs an action.

## Test cases
Acceptance 2:
- `aidlc op` and `intent` across a line break and an indent, beside `aidlc.ops.json`, a bare `aidlc` and `git status`: one span, `aidlc op intent`.
- Registered: `aidlc op intent` (alias), `aidlc card ship <id>`, `aidlc next --goal <id>` (options after a leaf), `aidlc review r3 status` (a command name after a leaf).
- Not registered: `aidlc task-loop <id>` gives `task-loop`; `aidlc card launch <id>` gives `card launch`; `aidlc directive` gives `directive`. `directive` begins a wrapped description line of the top-level help. IF the `run` description changes so that no line begins with `directive`, THEN BUILD picks another such word and reruns V7.

## RED
The five files name no unregistered command on the guidance card's base, so the real check passes there. The RED commit holds both tests and two stand-ins: `aidlcSpans` returns `[]`, and `unregistered` returns `undefined`. Acceptance 1 then fails at its first assertion, a file with no span. Acceptance 2 fails at its first assertion, the wrapped span. BUILD replaces the stand-ins with the check.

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

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype changes 41 lines outside this file. Recent card PRs wrote 32 to 52 lines of run records. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/templates.test.ts
```
- Expected exit code: 0
- Assertion: acceptance 1 and 2 pass, every other test of the file passes unchanged, and the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1290/`, Windows 11, Node 22.23.1: `red-2.txt`, `green-2.txt`, `dod-2.txt`, `mutants-2.txt` (script `s/mutants-2.sh`), `validate-2.txt`, prototype `proto-2.diff` on top of `proto-1.diff`, Codex round answers `answer-2-<n>.txt`.

## PR summary
### What
`tests/surface/templates.test.ts` now fails when an aidlc-loop skill file names an `aidlc` command path that the CLI does not register. Example: a span `aidlc task-loop <id>` fails with `task-loop`.
### Why / Intent
Issue 1290: the skill named `task-loop`, which no command registers, and no test caught it. A handwritten command list was not taken; it would drift from the CLI.
### How / Behaviour
How it works: `aidlcSpans` reads each backtick opener followed by `aidlc` and white space up to the first closing run of its length. Each opener is read on its own, so no fence, quote or stray backtick hides a span. A span in a fenced block is read too, so the check fails closed. `commandsOf` reads the `Commands:` list of `aidlc <words> --help` in process. `unregistered` walks the words to the first leaf command.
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
`templates.test.ts` adds acceptance 1 (the ten skill files) and acceptance 2 (the card's test cases).
Failure cases: the ten card mutants and eight span-pattern guards (S1 to S8), each applied alone, fail a test.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite and the build.
### Risk
Low: test only. A new `aidlc` span in a skill file must name a registered command path.
Failure and detection: an unregistered path fails acceptance 1 with the file, the span and the words.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-LOOP-COMMAND-VALIDATION, goal g-20261220180938-55ed2f, issue 1290.
### Docs
Not applicable: no loop behaviour changes, so no changelog fragment (non_goals).

## Attempt evidence
RED on 5f2d68cb (test with the two stand-ins, base 9bd6e8b4): both tests fail at their first assertion, not at load (`templates\claude: SKILL.md names an aidlc command`; the wrapped span gives `[]`).
GREEN on c7ec7f42. R3 decisions 1 to 3 found a fence, a quote or a stray backtick that hid a span. RED 2eabbd8f, 8c0458eb and 4c48575a fail acceptance 2. The fix at 63991c26 reads each opener on its own and drops the fence pattern.

| Item | Proof | Result |
|---|---|---|
| 1 | `templates.test.ts` acceptance 1 | pass |
| 2 | `templates.test.ts` acceptance 2; RED above | pass |
| 3 | V3 to V10 (`_local/lanes/T0-LOOP-COMMAND-VALIDATION/mutants.txt`), V1, V2 on the new pattern (`guards4.txt`) | 10 of 10 fail the named test |
| 4 | reviewer check: names come only from `runCliInProcess` help | R3 |
| 5 | the other 103 tests of `templates.test.ts`, no line changed | pass |
| 6 | `npm run typecheck`, `check:tree` included | pass |

Guard sweep: V1 to V8 and S1 to S8 (`guards4.txt`) loosen the guards; each fails a test. Equivalent: the list end `\n\n` (commander help ends at the list), the help status assertion (every call names listed commands) and the cache (speed only).
