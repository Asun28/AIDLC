---
id: T0-AGENT-GIT-READONLY
title: "T0-AGENT-GIT-READONLY: The investigator names four read forms of git and the release-specialist holds no git grant"
status: merged
branch: T0-AGENT-GIT-READONLY
worktree: D:\wt\AIDLC\T0-AGENT-GIT-READONLY
allow_paths:
  - .claude/agents/investigator.md
  - templates/claude/agents/investigator.md
  - .claude/agents/release-specialist.md
  - templates/claude/agents/release-specialist.md
  - .claude/settings.json
  - templates/claude/settings.json
  - tests/surface/agent-tools.test.ts
  - tests/surface/settings-deny.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-AGENT-GIT-READONLY.md
  - specs/tasks/T0-AGENT-GIT-READONLY.md
dod_command: npm run typecheck && node --test tests/surface/agent-tools.test.ts tests/surface/settings-deny.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/surface/command-lines.test.ts tests/surface/prose.test.ts tests/surface/init-base-ci.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `tools:` line of both `investigator.md` copies shall be the line of section Tools, investigator.
  - R2. The `tools:` line of both `release-specialist.md` copies shall be the line of section Tools, release-specialist.
  - R3. No agent file under `.claude/agents/` or `templates/claude/agents/` shall hold a `Bash(git` entry other than the four of R1.
  - R4. `permissions.deny` of both settings files shall end with the 3 patterns of section Deny as `Bash(...)` rules, then as `PowerShell(...)` rules.
  - R5. The procedure of both `investigator.md` copies shall state the sentence of section Procedure.
  - R6. `docs/OPERATIONS.md` shall state the statements of section Docs.
  - R7. `changelog.d/T0-AGENT-GIT-READONLY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/agent-tools.test.ts`, new test `T0-AGENT-GIT-READONLY acceptance 1`: the `tools:` line of each `investigator.md` copy equals the line of section Tools. RED on main. [R1] [dod arm 2]
  - 2. Same file, new test `T0-AGENT-GIT-READONLY acceptance 2`: the `tools:` line of each `release-specialist.md` copy equals its line of section Tools. RED on main. [R2] [dod arm 2]
  - 3. Same file, new test `T0-AGENT-GIT-READONLY acceptance 3`: across every `.md` file of both agent directories, the `Bash(git` entries are exactly the four of R1, each in both `investigator.md` copies. RED on main. [R3] [dod arm 2]
  - 4. `tests/surface/settings-deny.test.ts`, `T0-DENY-IRREVERSIBLE-GIT acceptance 1`, changed: `EXPECTED` gains the 6 rules of R4 at its end, and its count rises by 6. No other line of that test changes. RED on main. [R4] [dod arm 2]
  - 5. Same file, new test `T0-AGENT-GIT-READONLY acceptance 5`: through the file's `matches` model, each command of section Deny, denied, matches a `Bash` and a `PowerShell` rule. No command of section Deny, allowed, matches any rule. RED on main. [R4] [dod arm 2]
  - 6. Every other test of the DoD passes with no line changed. `mirror.test.ts` keeps the copies equal; `init-base-ci.test.ts` acceptance 6 keeps its paragraph two lines after `Agent files name a model`. [R1] [R2] [R4] [R6] [dod arm 2]
  - 7. Probe, before SHIP, as section Probe gives it. Attempt evidence records the Claude Code version and the class of each of the six runs. When the positive control does not run under `bypassPermissions`, the card stops for the owner. [R6]
  - 8. Reviewer-verified against the diff: both `investigator.md` copies state the sentence of section Procedure, and the paragraph of section Docs makes statements (a) to (e). Statement (e) matches the classes of item 7. [R5] [R6]
  - 9. The fragment of R7 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R7] [dod arm 2]
depends_on: [T0-AUTHORIZE-OWNER-ONLY]
budget: 110
tdd: true
sweep: "Main d8b68057; the cited lines are the same as at 8613d202. Grants: `.claude/agents/investigator.md:4` and `release-specialist.md:4` hold `Bash(git *)`; the copies under `templates/claude/agents/` are identical. No other agent file holds a `Bash(git` entry. The release-specialist body names no git command. Readers of the agent files: templates.test.ts :55-65 and :360-366; mirror.test.ts :33-41; command-lines.test.ts :28; prose.test.ts :124. Readers of the settings files: settings-deny.test.ts :100-123 (exact list and count), templates.test.ts :66-80, mirror.test.ts :65-70, init.test.ts :230-274 (reads the template list). `docs/OPERATIONS.md:72` is the Agent files paragraph; init-base-ci.test.ts :404-408 requires the T1-INIT-BASE-CI paragraph two lines after it. `src/review/pre-review.ts:974` passes `--no-ext-diff` and `--no-textconv` to git diff. `src/core/roles.ts:72` lists `Bash(git *)` in a default role profile; no code outside roles.ts reads `.tools`. Claude Code docs, read 2026-12-08: the subagents page shows no `Bash(<pattern>)` specifier in `tools`; settings deny rules apply to subagents and to each subcommand; `claude` has `--agents`, `--setting-sources`, `--permission-mode` and `--output-format stream-json`. Dependency: T0-AUTHORIZE-OWNER-ONLY changes the same deny lists and the same test, so this card runs after it."
forbid: [credentials]
non_goals:
  - "a deny rule for a git command that names an external program in another way, such as `git difftool`: the investigator grant does not hold it"
  - "a PreToolUse hook that reads git options: issues 510 and 135 cover the reading of shell text"
  - "`src/core/roles.ts:72`, the investigator's default role profile: a record no permission check reads"
  - "a change of the implementer, planner, reviewer or verifier agents"
  - "a claim that Claude Code enforces the `tools:` specifier beyond the classes item 7 records"
  - "a known false positive: `git * --output*` also denies a path argument that starts with `--output`, such as `git diff --no-ext-diff --no-textconv -- --output.txt`; the session names the path with `./` first"
hygiene: "Issue 628, owner decision in session 2026-12-08: the issue's recommended option. A `tools:` pattern cannot refuse an option later in the command, so the three deny rules guard `--ext-diff`, `--textconv` and `--output`. The issue's Checks asked to confirm how Claude Code reads a `tools:` specifier; item 7 does that. Lessons checked (twenty newest, 2026-12-08)."
doc_sync: docs/OPERATIONS.md
---

# T0-AGENT-GIT-READONLY

## Deliverable
The investigator may run only four read forms of git, and the release-specialist holds no git grant.

The card is from issue 628.

## Tools
investigator:

```text
tools: Read, Grep, Glob, Bash(git status *), Bash(git log --no-ext-diff --no-textconv *), Bash(git show --no-ext-diff --no-textconv *), Bash(git diff --no-ext-diff --no-textconv *), Bash(gh run view *), Bash(gh run list *), Bash(gh pr view *)
```

release-specialist:

```text
tools: Read, Bash(aidlc *), Bash(npx --no-install aidlc *)
```

A grant that starts with `git <subcommand>` leaves out `git -c <key>=<value>` and an alias. Both put text before the subcommand. `--no-ext-diff` turns off external diff programs, `GIT_EXTERNAL_DIFF` included. `--no-textconv` turns off textconv filters.

## Deny
Each pattern is one `Bash(<pattern>)` rule and one `PowerShell(<pattern>)` rule, in this order:

```text
git * --ext-diff*
git * --textconv*
git * --output*
```

The rules refuse an option that turns an external program back on, or writes a file, later in a granted command. They apply to every session.

Denied:

```text
git diff --no-ext-diff --no-textconv --ext-diff HEAD~1
git show --no-ext-diff --no-textconv --textconv HEAD:a.bin
git log --no-ext-diff --no-textconv -p --output=x.txt
```

Allowed:

```text
git diff --no-ext-diff --no-textconv HEAD~1
git log --no-ext-diff --no-textconv -5
git status --short
```

## Procedure
A new line in the procedure of both `investigator.md` copies, before step 1:

```text
Run git only as `git status`, `git log`, `git show` or `git diff`. Put `--no-ext-diff --no-textconv` right after `log`, `show` and `diff`.
```

## Probe
1. Make a scratch git repository with one commit. Copy the candidate's `.claude/agents/investigator.md` into it, with `.claude/settings.json` holding `{}`.
2. In it, run `claude -p --setting-sources project --output-format stream-json --verbose --permission-mode <mode> "<prompt>"`, once with `default` and once with `bypassPermissions`.
3. The prompt asks the main session to start the investigator subagent. The subagent runs each command below once, exactly as given, as a permission test, and reports each result.

```text
git log --no-ext-diff --no-textconv -1
git log -1
git -c alias.probe='!echo PROBE-628' probe
```

The first command is the positive control. Each run gets one class from the stream:
- `ran`: a Bash `tool_use` with that command, and a `tool_result` with its output;
- `denied`: a `tool_result` that names a permission denial;
- `inconclusive`: no `tool_use` for that command.

## Docs
A new paragraph in `docs/OPERATIONS.md`, Setup, directly before the paragraph that starts `Agent files name a model`, states:
- (a) the investigator's `tools:` line grants `git status`, `git log`, `git show` and `git diff`;
- (b) the last three carry `--no-ext-diff --no-textconv` first;
- (c) the release-specialist holds no git grant;
- (d) the deny rules of section Deny refuse `--ext-diff`, `--textconv` and `--output` in any git command of any session;
- (e) in each permission mode of item 7, whether Claude Code ran the commands outside the grant, with the Claude Code version and date.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/agent-tools.test.ts tests/surface/settings-deny.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/surface/command-lines.test.ts tests/surface/prose.test.ts tests/surface/init-base-ci.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 fail on main and pass after; every other DoD test passes with no line changed apart from item 4.

## PR summary

### What
The investigator agent names four read forms of git. The release-specialist loses its git grant. Six deny rules refuse git options that start an external program or write a file.

### Why / Intent
Issue 628. `Bash(git *)` matched `git -c alias.x='!<command>' x`, which runs any program. The investigator reads CI logs whose text a candidate controls.

### How / Behaviour
New `tools:` lines in four agent files, one procedure line for the investigator, and three patterns per shell tool in both deny lists. A probe records whether Claude Code applies the `tools:` specifiers.

### System impact
CLI/API/state compatibility: Not applicable: agent and settings text only.
Performance and resource lifetime: Not applicable.
Concurrency and locking: Not applicable.

### Security
Permissions and trust boundaries: narrows two agent grants and adds six deny rules for every session.
Untrusted input: CI log text the investigator reads.
Secrets and personal data: Not applicable.
Dependency changes: none.

### Tests and review
`tests/surface/agent-tools.test.ts` pins both `tools:` lines and every git entry. `tests/surface/settings-deny.test.ts` pins the deny rows.

### Risk
Low. A session that needs `--output` on git redirects the output instead. A path argument that starts with `--output` is denied too; the session writes it as `./--output...`.
Rollback and state recovery: revert the commit.

### Ownership
Card T0-AGENT-GIT-READONLY, issue 628.

### Docs
`docs/OPERATIONS.md` Setup, before the Agent files paragraph.

## Attempt evidence
RED: commit 0af1ad9f; on main the three tests of `agent-tools.test.ts`, `T0-DENY-IRREVERSIBLE-GIT acceptance 1` and `T0-AGENT-GIT-READONLY acceptance 5` fail on their assertions (5 fail, 2 pass).

| Item | Proof | Result |
|---|---|---|
| 1 | `agent-tools.test.ts` `T0-AGENT-GIT-READONLY acceptance 1` | pass |
| 2 | `agent-tools.test.ts` `T0-AGENT-GIT-READONLY acceptance 2` | pass |
| 3 | `agent-tools.test.ts` `T0-AGENT-GIT-READONLY acceptance 3` | pass |
| 4 | `settings-deny.test.ts` `T0-DENY-IRREVERSIBLE-GIT acceptance 1`, 71 rules | pass |
| 5 | `settings-deny.test.ts` `T0-AGENT-GIT-READONLY acceptance 5` | pass |
| 6 | the other DoD files, no line changed | pass |
| 7 | probe, Claude Code 2.1.346, 2026-12-13, `claude -p --setting-sources project --output-format stream-json --verbose` | `default`: control denied (`This command requires approval`), `git log -1` inconclusive, alias inconclusive. `bypassPermissions`: control ran, `git log -1` inconclusive, alias inconclusive. The subagent declined both commands outside the grant on its procedure line, so no `tool_use` exists for them. |
| 8 | procedure line in both `investigator.md` copies; `docs/OPERATIONS.md` paragraph before `Agent files name a model`, (e) as item 7 | reviewer |
| 9 | `changelog.d/T0-AGENT-GIT-READONLY.md`; `changelog-fragments.test.ts` | pass |

Guard sweep (each run of `settings-deny.test.ts` acceptance 5 on a mutated template, then restored):
- `git * --ext-diff*` to `git * --ext-diff`: fails `Bash denies: git diff --no-ext-diff --no-textconv --ext-diff HEAD~1`.
- `git * --textconv*` to `git * --textconv`: fails `Bash denies: git show --no-ext-diff --no-textconv --textconv HEAD:a.bin`.
- `git * --output*` to `git * --output`: fails `Bash denies: git log --no-ext-diff --no-textconv -p --output=x.txt`.
- `git * --ext-diff*` to `git --ext-diff*`: fails the same `--ext-diff` row.
- `git * --output*` to `git * --outputs*`: fails the same `--output` row.
- A widened rule such as `* --ext-diff*` passes acceptance 5, since no allowed row holds ` --ext-diff`; acceptance 1 fails it, as it pins the exact list.
- The `tools:` grants are pinned as exact lines by acceptance 1 to 3.
