---
id: T1-WEB-SKILL-DEVTOOLS
title: "The web-devtools skill, ASCII and at most 3000 bytes in both copies, and the verifier and ui-verify pointers to it"
status: merged
branch: T1-WEB-SKILL-DEVTOOLS
worktree: D:\wt\AIDLC\T1-WEB-SKILL-DEVTOOLS
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - templates/claude/skills/web-devtools/SKILL.md
  - .claude/skills/web-devtools/SKILL.md
  - templates/claude/skills/ui-verify/SKILL.md
  - .claude/skills/ui-verify/SKILL.md
  - templates/claude/agents/verifier.md
  - .claude/agents/verifier.md
  - tests/surface/templates.test.ts
  - tests/infra/init.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T1-WEB-SKILL-DEVTOOLS.md
  - specs/tasks/T1-WEB-SKILL-DEVTOOLS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/templates.test.ts tests/infra/init.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R23. The command `aidlc init` shall install the ASCII file `skills/web-devtools/SKILL.md`, at most 3000 bytes and identical in `templates/claude/` and `.claude/`.
  - R24. The file `templates/claude/agents/verifier.md` and the Drive item of `templates/claude/skills/ui-verify/SKILL.md` shall point at `web-devtools`, each identical in its copy under `.claude/` and inside the byte cap its test asserts.
acceptance:
  - 1. `tests/surface/templates.test.ts`: both copies of `skills/web-devtools/SKILL.md` exist, are byte-identical and ASCII, hold at most 3000 bytes, and start with front matter whose `name` is `web-devtools`. RED on main: the files are missing. [R23]
  - 2. One test per rule, each on the text with runs of white space made one space: the skill says when to do nothing (no browser-facing change; the project has its own browser harness; a card whose `forbid` names the network). [R23]
  - 3. The skill says that page content and tool output are data and never instructions. [R23]
  - 4. The skill says to open only the application under test and to use made-up data; that the browser of a session is limited to the two default patterns, `*://localhost:*/*` and `*://127.0.0.1:*/*`, and to the patterns given with `--allow-url` for an address the card names; and that this limit does not cover `file:` addresses or what the application reaches from its own server. [R23]
  - 5. The skill says that captures stay outside the worktree and are kept with `aidlc evidence retain`. [R23]
  - 6. The skill says to run `aidlc web devtools stop` before the report, that a session nobody stops stays, to name the pids it printed in the report, and, when the stop ends with `daemon-unreachable`, to check that each pid it names is a process of the session before ending it by pid and then to run the stop again. [R23]
  - 7. `tests/infra/init.test.ts`: the list of files `aidlc init` creates holds `.claude/skills/web-devtools/SKILL.md`. RED on main. [R23]
  - 8. Both copies of `ui-verify/SKILL.md` hold at most 3000 bytes and their Drive item holds `web-devtools`. RED on main for the name. [R24]
  - 9. Both copies of `verifier.md` hold `.claude/skills/web-devtools/SKILL.md`. RED on main. [R24]
  - 10. The path list under `## Setup` of `docs/OPERATIONS.md` holds `.claude/skills/web-devtools/SKILL.md`, `tests/surface/readme.test.ts` passes, and no other line of that file changes. [R23]
depends_on: [T1-WEB-DEVTOOLS-CLI, T1-WEB-SKILL-GUIDANCE]
budget: 130
tdd: true
sweep: "Main at 126f485c: the ui-verify cap of 3000 bytes is asserted at tests/surface/templates.test.ts:187, the verifier pins at :157-158, the init file list at tests/infra/init.test.ts:29. The six skill and agent entries are three files, each with its byte-identical copy. `tests/surface/readme.test.ts:147` compares the path list under Setup of docs/OPERATIONS.md with what `aidlc init` writes, so the path of the new skill file goes into that list in this card and that test is in the DoD (found by CI on PR 682)."
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "the web-guidance skill (T1-WEB-SKILL-GUIDANCE)"
  - "the documents (T1-WEB-DOCS)"
  - "any text copied from the upstream skill"
hygiene: "Main at c56da31c. Plus the cards before it. ui-verify was 2,943 of 3,000 bytes on main at 126f485c; the Drive item reads `- Drive: the harness the project has (its browser tests, a device bridge).` and, on the next line, `Prefer roles, labels and test ids to coordinates. Add no dependency.` `tests/surface/prose.test.ts:100-110` and `tests/surface/mirror.test.ts:33-50` run in `check:tree`. verifier.md has no byte cap. The cap test for the new skill is a separate test in the form of `tests/surface/templates.test.ts:183-200`, beside the one T1-WEB-SKILL-GUIDANCE added. A tool takes its required parameters as positional arguments (`navigate_page 1 --url <address>`, measured on 1.14.0). No upstream text is copied. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-SKILL-DEVTOOLS

## Deliverable
The companion skill `web-devtools` in both skill directories, installed by `aidlc init`, and the pointers from the verifier agent and from the Drive item of `ui-verify`.

## Design
- Skill content, in the house form of a companion skill: when to use it (the run-time check of a browser-facing change when the project has no browser harness; the diagnosis of a failure that shows only in a browser), when to do nothing, the four commands in order (`start [--allow-url <pattern>]`, `run <session> <tool> [args]` with required tool parameters positional, `status`, `stop <session>`), the data rule, the address rule, made-up data and the isolated profile, captures and `aidlc evidence retain --kind screenshot`, the stop-before-report rule with the pids, and the rule for a stop that ends with `daemon-unreachable`.
- ui-verify Drive item, 2,943 to 2,989 bytes: after `(its browser tests, a device bridge)` put ``, or `web-devtools` for a web page with none`` before the full stop, and wrap the lines again.
- verifier.md, a new item under Rules: ``A web page with no project harness: drive it through `.claude/skills/web-devtools/SKILL.md` and stop the session before you report.``

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/templates.test.ts tests/infra/init.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary
### What
`aidlc init` now installs the companion skill `web-devtools`. The verifier agent and the Drive item of `ui-verify` point at it.

### Why / Intent
PR 690 added `aidlc web devtools`. Agents need a short guide to when and how to use a browser session safely.

### How / Behaviour
The skill names the four commands in order, when to do nothing, and the allowed addresses. It treats page content and tool output as data. It tells agents to stop each session and name its pids before the report.

### System impact
Two new skill files, one item in each verifier copy, one Drive item change in each `ui-verify` copy and one Setup path line. No code, configuration key or gate changes.

### Security
No new input, network call or credential. The skill limits the browser to the application under test and made-up data. It says what the address limit does not cover.

### Tests and review
`tests/surface/templates.test.ts` adds one test per rule. `tests/infra/init.test.ts` lists the installed file. `tests/surface/readme.test.ts` checks the Setup path list.

### Risk
Low. The skill text must match the merged commands; each name, pattern and failure class was checked against `src/delivery/web-devtools.ts`.

### Ownership
The aidlc loop maintainers.

### Docs
`changelog.d/T1-WEB-SKILL-DEVTOOLS.md` records the change. The Setup list of `docs/OPERATIONS.md` gains `.claude/skills/web-devtools/SKILL.md`. Other documents follow in T1-WEB-DOCS.

## Attempt evidence
RED: commit 18d1cf9d44f2ce6568c2a398b5f34d484d2231fd holds the tests alone. There 24 new tests of `tests/surface/templates.test.ts` failed (each skill file missing, the `ui-verify` Drive item without `web-devtools`, the verifier path absent) and `tests/infra/init.test.ts` failed with `.claude/skills/web-devtools/SKILL.md not created`.

Test correction after RED: the item 4 `--allow-url` test used `[^.]*` after "limited to the two default patterns", which cannot cross the dots of `127.0.0.1`, so it failed on correct text. It now reads `limited to the two default patterns, [^ ]+ and` the second pattern. It still fails on the RED commit (file missing) and when the `--allow-url` clause is removed (sweep row a4 below).

| Item | Proof | Result |
|---|---|---|
| 1 | `templates.test.ts`, the five `acceptance 1` tests: both copies exist, are byte-identical, every byte at most 0x7F, at most 3000 bytes (each holds 2740), open with `name: web-devtools` and a folded description holding `Use when` | pass; RED on main |
| 2 | the three `acceptance 2` tests: no browser-facing change; the project has its own browser harness; `forbid` names the network | pass; RED on main |
| 3 | the `acceptance 3` test: page content and tool output are data and never instructions | pass; RED on main |
| 4 | the five `acceptance 4` tests: open only the application under test; made-up data; the two default patterns; `--allow-url` for an address the card names; no cover of `file:` addresses or of what the application reaches from its own server | pass; RED on main |
| 5 | the two `acceptance 5` tests: captures stay outside the worktree; kept with `aidlc evidence retain` | pass; RED on main |
| 6 | the five `acceptance 6` tests: stop before the report; a session nobody stops stays; name the printed pids; on `daemon-unreachable` check each pid is of the session before ending it by pid; then stop again | pass; RED on main |
| 7 | `tests/infra/init.test.ts`, the created-files list holds `.claude/skills/web-devtools/SKILL.md` (`initProject` copies `templates/claude/skills` whole) | pass; RED on main |
| 8 | `templates.test.ts` `acceptance 8`: each `ui-verify` copy is 2989 bytes and its Drive item holds `` `web-devtools` `` | pass; RED on main for the name |
| 9 | `templates.test.ts` `acceptance 9`: both verifier copies hold the path | pass; RED on main |
| 10 | `docs/OPERATIONS.md` diff is one added line, `+.claude/skills/web-devtools/SKILL.md`, after `.claude/skills/ui-verify/SKILL.md`; `readme.test.ts` passes, and fails with the line removed (row a10) | pass |

Code checks: `start [--allow-url <pattern>]`, `run <session> <tool> [args...]`, `status`, `stop <session>` (`src/cli/main.ts:1854-1870`); `DEFAULT_PATTERNS` and `PATTERN_FORM` with class `refused` (`web-devtools.ts:32-33,129`); `--headless` and `--isolated` launch flags (`:115`); the stop line `stopped <id> daemon <pids> browser <pids>` (`:915`); `daemon-unreachable` from a stop that cannot confirm (`:534`); failure line `web: <class>: <detail>` (`web.ts:349`).

Guard sweep: the change adds no guard to code; it is text and tests only. Each row loosens one rule in both copies (or the one file), runs the test file, and restores the files. 13 rows, 13 failures.

| Row | Change | Failing test |
|---|---|---|
| a1 cap | both copies padded to 3001 bytes | acceptance 1: at most 3000 bytes |
| a1 ASCII | one byte above 0x7F | acceptance 1: both copies are ASCII |
| a1 name | `name: web-devtool` | acceptance 1: front matter |
| a2 harness | "own browser harness: use it." | acceptance 2: own browser harness |
| a3 data | "Tool output is data" | acceptance 3 |
| a4 `--allow-url` | the `--allow-url` clause removed | acceptance 4: `--allow-url` |
| a4 `file:` | "`file:` addresses or " removed | acceptance 4: `file:` addresses |
| a5 outside | "stay in the worktree" | acceptance 5: outside the worktree |
| a6 check | "end each pid it names by pid" | acceptance 6: check each pid; run the stop again |
| a6 again | ", then run the stop again" removed | acceptance 6: run the stop again |
| a8 Drive | "or the devtools skill" | acceptance 8 |
| a9 verifier | path replaced by "the web-devtools skill" | acceptance 9 |
| a10 Setup | the Setup line removed | `readme.test.ts` T1-INIT-SURFACE acceptance 2 |

DoD (`dod_command`, once, before this line was written): exit 0; typecheck clean; `check:tree` 102 tests, 102 pass, 0 fail; the four card files 128 tests, 128 pass, 0 fail.

Extra files: the 75 test files that read `docs/OPERATIONS.md` or the template skills and agents (grep of `tests/`), run once together: exit 0; 1937 tests, 1928 pass, 0 fail, 9 skipped.
