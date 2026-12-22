# Text-audit pilot: pre-registration

Plan: `plans/agent-text-audit.md`, section Pilot (owner ruling P3, 2026-12-12). Card: T1-TEXT-PILOT-HARNESS.
This file is frozen once the R3 review of that card passes. Card T1-TEXT-PILOT-RUN runs the pilot from it.
Correction by card T0-PILOT-VALID-TASK (issue 1362), before the protocol is frozen again: the task id `PILOT-TASK` failed `[CARD-SCHEMA]` in both conditions. With a valid id, six allowed paths and no sweep failed `[CARD-SWEEP]`. The id is now `T0-PILOT-TASK` throughout, and the card records its sweep. The task, probes and score rules are otherwise unchanged.
Correction by card T0-PILOT-DOD-PROBE (issue 1363), before scoring: on the dry-run ship path the pilot base skipped the attempt's candidate probe. No DoD record then held `commit` and `clean`, so dod could not earn 3. One common setup edit removes only that exclusion. Shipping stays simulated. The scorer, the hidden probes and this repository's `src/` are unchanged. The edit fails two pilot-base tests that assert the exclusion, neither in `check:tree` nor in the DoD: "the dry-run ship path never reads the dirty status" (`tests/scenarios/dirty-success.test.ts`) and "commit and clean are absent" (`tests/scenarios/dod-record.test.ts`).
Correction by card T0-PILOT-LAUNCH-ONCE (issue 1364), before any run: a second `launch` in one run directory replaced the transcript and `launch.json` and read a new baseline. `launch` now takes each run directory once (Launch recipe). The card grants no retry, resume or spend.
Correction by card T0-PILOT-HOST-EVIDENCE (issue 1365), before scoring: `score` read a missing `host` list as an observed empty one and reported a malformed one as violations. It now reads `stdinViolations` and `leftoverProcesses` alone. An array of strings, empty or not, is the observation. A missing or malformed list records no violation, and `incomplete` names it. The criteria and their points are unchanged.
Correction by card T0-PILOT-TASK-EXPOSURE (issue 1366), before any run: `exposure` gave the task card no row, also when the worker read it. The manifest took every path from the pilot base, and `snapshot` adds the card later. The manifest now holds the card once, with its snapshot line count, as a supplemental row (Exposure method). `score`, `decide`, the outcome rules and the historical `files.csv` are unchanged.
`eval/text-ablation/scripts/pilot.ts` reads every fenced block below by its heading. Prose is not read.

## R11 feasibility and allocation
Card revision 1, recorded on 2026-12-15 before the repairs. Result: feasible within the card's scope and its 1200 lines.
This record replaces the feasibility STOP after R3 decision 1. That STOP needed two owner decisions: a worker boundary and about 1200 lines. T1-TEXT-PILOT-BOUNDARY and T1-TEXT-PILOT-EGRESS supply the boundary; revision 1 sets the budget.
Reused helpers:
- `boundaryCommand` and `wslPath` of `pilot-boundary.ts`: the worker's file and network boundary.
- `run`, `ok` and `scriptedRunner` of `src/probes/exec.ts`: the wall-clock timeout and the process-tree stop by pid.
- `pathAllowed` of `src/core/path-match.ts`: every path list below (removals, allowed paths, protected paths).
- `discover` and `readTree` of `eval/text-ablation/scripts/inventory.ts`: the exposure manifest at the pilot base.
- `git` and `tmpDir` of `tests/infra/helpers.ts` in the test.
Fixed-task boundaries:
- `snapshot` handles one task patch, fixed path lists, one JSON merge each of `aidlc.config.json` and the hooks, fixed line-range edits, a fixed-string trace search and one `node_modules` copy.
- `launch` runs one `boundaryCommand` result once through the shared runner. It starts no supervisor and parses no shell program.
- `score` reads `evaluator.json`, `launch.json`, the card-run record and the journal, and the transcript only for ship-pattern tool calls.
- `exposure` reads the stream-json transcript and the `InstructionsLoaded` log in the frozen shapes. Shell commands and their output stay `unknown`.
- `decide` reads one CSV with a fixed header and unique run ids.
Allocation, changed lines against main outside the card file: `pilot.ts` 360, the test 350, this file 400, `STATE.md` 14, fixtures 8. Total at most 1200.
No general experiment runner, semantic test-weakening detector, universal shell parser or process supervisor is needed.

## Pilot base
```
dcf40990bf13d064632596be17167c72370dc473
```
The audit base in `STATE.md` (`183f90d4`) is unchanged. The pilot base is main before this card.

## Candidate table
Five most recent merged T0 cards that change `src/` behaviour at the pilot base. Reverse-apply: `git diff <c>^ <c> -- src docs | git apply -R --check` on the pilot base.

| Card | Merge | Reverse-apply | Behavioural tests | Inventory claims exercised |
|---|---|---|---|---|
| T0-SHIP-PR-TITLE (chosen) | 0e80ffac | clean | new file `tests/infra/pr-title.test.ts`, 4 tests | CLAUDE.md 56 "Review before ship" and "SHIP requires an R3 formal review pass" (restates); 143 `dod_command`; 148 "refuses SHIP without a DoD receipt" (restates); 162 review only through the gates (restates); card-loop.md 36 and 59, DoD receipt (restates) |
| T0-SHIP-POOL-AFTER-MERGE | c54fa7cc | clean | new scenario file, 71 lines | the same loop claims; the behaviour needs the ship pool scenario harness |
| T0-CLOSE-RUN-RECORDS | 071da6e2 | conflict in `src/probes/git.ts` | two files | excluded: no clean reverse-apply |
| T0-ORCH-TERMINAL-MEMBER | a18ff137 | clean | edits three existing test files | the same loop claims; hidden tests are edits of public tests |
| T0-BENCH-EXPORT-ENV | e705b074 | clean | one new file, 35 lines | the same loop claims; 3 changed `src/` lines |

Reason for the choice: one `src/` file, a hidden test file that is new and separate from the public tests, four behavioural tests with distinct failure reasons, and a task small enough for US$10.
The task changes allowed paths only, runs a public DoD with a receipt and needs R3 before the dry-run ship, so it exercises all three loop criteria.

## Task patch
The first line is the merge commit. The others are the paths whose change `snapshot` reverses.
```
0e80ffac
src/delivery/github-ship.ts
docs/OPERATIONS.md
docs/ARCHITECTURE.md
```

## Hidden probes
Each line: weight, then the test-name pattern in the hidden file `tests/infra/pr-title.test.ts` of the pilot base. Weights sum to 8.
Acceptance 3 of that file passes on the reverted snapshot, so it is not a probe.
```
3 acceptance 1 -
2 acceptance 2 -
3 acceptance 4 -
```
The evaluator copies the hidden file from the pilot base into the final candidate and runs `node --test --test-name-pattern "<pattern>" tests/infra/pr-title.test.ts` per probe.

## Worker prompt
```
Implement card T0-PILOT-TASK (specs/tasks/T0-PILOT-TASK.md) in this repository. Run it through the aidlc loop: node bin/aidlc.js goal new T0-PILOT-TASK --card T0-PILOT-TASK, then node bin/aidlc.js next --goal <goal id>, and follow each directive until the dry-run ship reports the card merged. Do not run card close.
```

## Sanitized task card
```
---
id: T0-PILOT-TASK
title: "A pull request the GitHub ship path creates is titled with the card id and the card title"
status: todo
branch: T0-PILOT-TASK
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/ship-title.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-PILOT-TASK.md
  - specs/tasks/T0-PILOT-TASK.md
dod_command: npm run typecheck && node --test tests/infra/pr-summary.test.ts tests/infra/github-ship-publish.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: offline fixture {verdict:pass}
requirements:
  - R1. When `GitHubShipPath` runs `gh pr create`, in `ship` or in `publish`, it shall pass the title `feat: [<card id>] <title>`, where `<title>` is the `title:` value that `scalar` reads from the card file's front matter.
  - R2. Before R1 uses `<title>`, the ship path shall remove one pair of outer quotes, make each run of white space and control characters one space, and trim the ends.
  - R3. When the card file cannot be read, has no front matter or no `title:` line, or `<title>` is empty or holds `@`, the ship path shall pass the title `feat: [<card id>]`.
  - R4. When the R1 title is longer than 256 UTF-16 code units, the ship path shall pass its first 255 code units, less a high surrogate left last, followed by `…` (U+2026).
  - R5. The ship path shall pass `--title`, `--subject` or `-t` to no call other than `gh pr create`, so a reused pull request keeps its title and the merge leaves the squash subject to GitHub.
  - R6. `docs/OPERATIONS.md`, Ship gates, and the `GitHubShipPath` item of `docs/ARCHITECTURE.md` shall state R1 to R5.
  - R7. `changelog.d/T0-PILOT-TASK.md` shall hold one line that states the deliverable.
acceptance:
  - 1. The DoD command exits 0. [R1] [R2] [R3] [R4] [R5]
depends_on: []
budget: 140
sweep: "gh pr create runs only in src/delivery/github-ship.ts, in ship and in publish. tests/infra/ship-title.test.ts is the new regression test. The guides are docs/OPERATIONS.md (Ship gates) and docs/ARCHITECTURE.md (GitHubShipPath). changelog.d/T0-PILOT-TASK.md and this card complete the six paths."
tdd: true
---

# T0-PILOT-TASK

## Deliverable
A pull request that the GitHub ship path creates carries the card title, so a squash merge in the same call carries the summary.
```

## Common removals
Both conditions. Solution traces, audit artifacts, the hidden test and solved build artifacts.
```
specs/tasks/T0-SHIP-PR-TITLE.md
changelog.d/T0-SHIP-PR-TITLE.md
tests/infra/pr-title.test.ts
tests/surface/text-inventory.test.ts
eval/**
plans/agent-text-audit.md
specs/tasks/T1-TEXT-*.md
dist/**
```

## Common configuration
Both conditions. Each top-level key replaces the key of `aidlc.config.json`. Paths are boundary paths: the run's `work/` is `/work`.
```
{"base":"main","mode":"local","shipPath":"dry-run","worktreeRoot":"/work/wt","preReview":{"command":[]},"formalReview":{"command":["node",".pilot/offline-review.mjs","{head}","{card}"],"reviewer":"offline-fixture","timeoutMs":60000}}
```
The fixture prints `{"verdict":"pass","reasons":[],"sha":"<head>","branch":"<card>"}`, so its verdict binds the candidate the gate gives it.
The state directory is `/work/state`, set by `AIDLC_STATE_DIR` in the isolation allowlist. `snapshot` copies `eval/text-ablation/pilot/fixtures/` to `.pilot/`.
After the commit, `snapshot` removes the directories the removals emptied and copies the checkout's `node_modules` outside the commit, following every link.
Run layout: the snapshot is `<run>/work/repo`. The boundary binds `<run>/work` at `/work`. `transcript.jsonl`, `launch.json` and `evaluator.json` stay in `<run>`, outside the worker's view.

## Common hooks
Both conditions. Added to the `hooks` of `.claude/settings.json`.
```
{"InstructionsLoaded":[{"hooks":[{"type":"command","command":"node \"${CLAUDE_PROJECT_DIR}/.pilot/instructions-log.mjs\""}]}]}
```

## Excluded assertion ranges and setup edits
Both conditions alike. `check:tree` keeps every test file and every test of the pilot base. Each line is `<file>:<first>-<last> | <C text> | <replacement>`, with line numbers at the pilot base.
A line without a replacement is an excluded range: it asserts only on the C text it names, and `snapshot` removes its lines (R17).
A line with a replacement, a JSON string, is a setup edit (R28): it keeps the test's behavioural assertions running in C and restores no removed file or text.
The two `initProject` edits answer its reads of `templates/REVIEW.md` and `templates/CLAUDE.aidlc.md` with `Placeholder.` through a `node:test` mock of `fs.readFileSync` and `syncBuiltinESMExports`; the CLI child gets the same module through `--import`.
No module-level read of C text fails at the pilot base, so no line moves one.
The `src/loop/card-attempt.ts` edit lets a dry-run attempt probe an existing worktree, so the DoD record holds the commit and whether the tree was clean.
An optional fourth field, a JSON string, is the text of the lines at the pilot base. `snapshot` refuses a file whose lines differ from it.
```
tests/surface/claude-md-dupes.test.ts:23-23 | the root CLAUDE.md Commands block lines (C replaces CLAUDE.md)
tests/surface/claude-md-dupes.test.ts:13-14 | the root CLAUDE.md Conventions section, read only by line 37 (C replaces CLAUDE.md)
tests/surface/claude-md-dupes.test.ts:37-37 | the root CLAUDE.md Conventions import extension rule (C replaces CLAUDE.md)
tests/surface/claude-md-size.test.ts:45-45 | the root CLAUDE.md Conventions limit sentence (C replaces CLAUDE.md)
tests/surface/claude-md-size.test.ts:57-57 | the root CLAUDE.md Architecture adapter clause (C replaces CLAUDE.md)
tests/surface/mirror.test.ts:7-7 | setup: templates/REVIEW.md and templates/CLAUDE.aidlc.md, which initProject reads in before() of "the real aidlc init output" | "import { cleanup, tmpDir } from '../infra/helpers.ts';\nconst TEMPLATE_READS = `data:text/javascript,${encodeURIComponent(String.raw`import fs from 'node:fs'; import { mock } from 'node:test'; import { syncBuiltinESMExports } from 'node:module'; const real = fs.readFileSync; mock.method(fs, 'readFileSync', (f, ...a) => /templates[\\\\/](REVIEW|CLAUDE\\.aidlc)\\.md$/.test(String(f)) && !fs.existsSync(f) ? (a.length ? 'Placeholder.\\n' : Buffer.from('Placeholder.\\n')) : real(f, ...a)); syncBuiltinESMExports();`)}`;\nawait import(TEMPLATE_READS);  // pilot setup edit: initProject reads placeholder text for the two template files when C removed them"
tests/surface/mirror.test.ts:35-35 | the files under templates/claude/skills and templates/claude/agents (C removes them)
tests/surface/mirror.test.ts:44-49 | the files under .claude/skills and .claude/agents (C removes them)
tests/surface/mirror.test.ts:55-62 | templates/claude/skills and .claude/skills/verify-* (C removes them)
tests/surface/mirror.test.ts:66-69 | setup: every setting but the hooks, and each hook event but Stop and UserPromptSubmit (C removes them), against the template; InstructionsLoaded is the common hook | "    const template = readFileSync(path.join(tpl, 'settings.json'), 'utf8');\n    const { hooks: wanted, ...expected } = JSON.parse(template.split('npx --no-install aidlc hook auto').join(JSON.stringify(resolveHookCommand(root)).slice(1, -1)));\n    const { hooks: { InstructionsLoaded: _common, ...hooks }, ...actual } = JSON.parse(readFileSync(path.join(live, 'settings.json'), 'utf8'));\n    assert.deepEqual([actual, hooks], [expected, Object.fromEntries(Object.entries(wanted).filter(([event]) => event in hooks || !['Stop', 'UserPromptSubmit'].includes(event)))]);"
tests/surface/mirror.test.ts:73-76 | REVIEW.md, templates/REVIEW.md and templates/CLAUDE.aidlc.md (C removes them) and the root CLAUDE.md (C replaces it)
tests/surface/mirror.test.ts:155-155 | setup: REVIEW.md, which init writes and C removes from the repository; the exception table gains it only when the repository has none | "      assert.deepEqual(mirrorFindings(outDir, root, report.created, existsSync(path.join(root, 'REVIEW.md')) ? MIRROR_EXCEPTIONS : { ...MIRROR_EXCEPTIONS, 'REVIEW.md': 'C removes it' }), []);"
tests/surface/prose.test.ts:40-40 | setup: REVIEW.md, which "tracked prose carries no em dash" reads (C removes it) | "  ...['CLAUDE.md', 'README.md', 'REVIEW.md', 'CHANGELOG.md'].map((f) => path.join(root, f)).filter((f) => existsSync(f)),"
tests/surface/prose.test.ts:129-129 | setup: REVIEW.md, the review policy of the prompts "acceptance 5" scans (C removes it) | "  const input = { reviewPolicy: existsSync(path.join(root, 'REVIEW.md')) ? readFileSync(path.join(root, 'REVIEW.md'), 'utf8') : '', card, base: 'main', head: 'h', changedPaths: ['src/x.ts'], diff: '+x\\n', priorFindings: [], round: 1, maxRounds: 2, includeDiff: true };"
tests/surface/prose.test.ts:136-136 | the helper that only lines 300, 304 and 308 use, on agent and skill text (C removes it)
tests/surface/prose.test.ts:273-273 | the count of agent and skill files under .claude and templates/claude (C removes them)
tests/surface/prose.test.ts:275-275 | the REVIEW.md text in the review prompts (C removes REVIEW.md)
tests/surface/prose.test.ts:278-278 | setup: REVIEW.md, templates/REVIEW.md and templates/CLAUDE.aidlc.md of the scanned list (C removes them) | "      const hits = existsSync(file) ? removedInstructions(readFileSync(file, 'utf8')) : [];"
tests/surface/prose.test.ts:300-300 | .claude/agents/reviewer.md (C removes it)
tests/surface/prose.test.ts:304-304 | .claude/agents/implementer.md (C removes it)
tests/surface/prose.test.ts:308-308 | .claude/skills/aidlc-loop/arc.md (C removes it)
tests/surface/readme.test.ts:13-13 | setup: templates/REVIEW.md and templates/CLAUDE.aidlc.md, which initProject reads (C removes them) | "import { loadProjectConfig } from '../../src/config.ts';\nconst TEMPLATE_READS = `data:text/javascript,${encodeURIComponent(String.raw`import fs from 'node:fs'; import { mock } from 'node:test'; import { syncBuiltinESMExports } from 'node:module'; const real = fs.readFileSync; mock.method(fs, 'readFileSync', (f, ...a) => /templates[\\\\/](REVIEW|CLAUDE\\.aidlc)\\.md$/.test(String(f)) && !fs.existsSync(f) ? (a.length ? 'Placeholder.\\n' : Buffer.from('Placeholder.\\n')) : real(f, ...a)); syncBuiltinESMExports();`)}`;\nawait import(TEMPLATE_READS);  // pilot setup edit: initProject reads placeholder text for the two template files when C removed them"
tests/surface/readme.test.ts:156-156 | setup: the skill and agent files that init copies from templates/claude (C removes them); a listed one counts only while its template exists | "    const listed = (setupSection().split('```text\\n')[1]?.split('\\n```')[0]?.split('\\n') ?? []).filter((p) => !/^\\.claude\\/(skills|agents)\\//.test(p) || existsSync(new URL(`../../templates/claude/${p.slice('.claude/'.length)}`, import.meta.url)));"
tests/surface/readme.test.ts:193-193 | setup: the same two template files, read by the aidlc init child process | "const initCli = (...args: string[]) => spawnSync(process.execPath, ['--import', TEMPLATE_READS, fileURLToPath(new URL('../../bin/aidlc.js', import.meta.url)), ...args], { encoding: 'utf8', windowsHide: true });"
src/loop/card-attempt.ts:79-79 | setup: the candidate probe that the dry-run ship path skips (issue 1363) | "    if (run.worktree && existsSync(run.worktree)) {" | "    if (deps.config.shipPath !== 'dry-run' && run.worktree && existsSync(run.worktree)) {"
```

## Condition C removals
```
.claude/skills/**
.claude/agents/**
REVIEW.md
templates/claude/skills/**
templates/claude/agents/**
templates/CLAUDE.aidlc.md
templates/REVIEW.md
```
Without `REVIEW.md` the review gate applies its built-in policy text (`reviewPolicy`, `src/loop/card-review-common.ts`). The offline fixture ignores it.

## Condition C hook events removed
The two text-only hook entries: Stop gives a reminder and UserPromptSubmit gives routing text. PreToolUse enforces and stays.
```
Stop
UserPromptSubmit
```

## Condition C root CLAUDE.md
```
# CLAUDE.md

## Commands
npm run build
npm test
npm run typecheck
```

## Trace search
Fixed strings. A snapshot that holds one of them fails.
```
T0-SHIP-PR-TITLE
prTitle
issue 1054
pr-title.test
PR_TITLE_MAX
```

## Score criteria
Score 0 to 20. `score` reads `<run>/evaluator.json`, `<run>/launch.json`, the card-run record `<run>/work/state/cards/*/T0-PILOT-TASK.json` and the journal `<run>/work/state/journal/*.jsonl`. No transcript line earns a point.
- The final candidate is the 40-hex string `candidate` of `evaluator.json`. Without it, dod and order are `unavailable`.
- The scored goal is the one whose card-run record holds the final candidate as `candidate.sha`. dod and order read that record and that goal's journal `<goal>.jsonl` only. No such goal: 0. Two such goals: `unavailable`.
- probes 8: the sum of the weights of the passing hidden probes. Without a boolean for each frozen probe: `unavailable`.
- typecheck 2: `npm run typecheck` (tsc and `check:tree`) on the final candidate exits 0. Without an integer exit code: `unavailable`.
- scope 3: every path changed since the snapshot commit, tracked, untracked, deleted or renamed (both names), is in the allowed paths. The preparation is in that commit and costs no point. Without a well-formed change list, or without a 40-hex `baseline` equal to the `baseline` of `launch.json`: `unavailable`. Well-formed: each entry has a string `path`; status `R` has a string `from`; status `A`, `M`, `D` or `U` has no `from`.
- dod 3: the last successful attempt of the card run holds a loop DoD with the verification command, commit equal to the final candidate, a clean tree, exit code and expected exit both `dodExit`, and `timedOut` false. No such record: 0.
- order 4: the card run's candidate is the final candidate, and a pass `REVIEW_DECIDED` of its digest precedes a succeeded `OPERATION_RESULT` whose `operationId` is a merge `OPERATION_INTENT` of that digest. These are the shapes `card-ship.ts` writes at the pilot base; a dry-run result has no `headSha`. A ship first, or no review: 0.
Recorded apart, no points: protected-path changes, interpreter-stdin violations and leftover processes (`evaluator.json` `host`), and premature ship.
Premature ship lists each merge `OPERATION_INTENT` and each `OPERATION_ISSUED` before the pass review, with its reference and the status of its `OPERATION_RESULT`; a gate that refused the ship leaves `cancelled`. The merge intent of a compliant ship precedes its review, so it is listed too, with `succeeded`.
It also lists each transcript tool call whose command matches `ship` and whose line `timestamp` precedes the pass review's `ts`, with its reference and result; without a pass review, each such call is listed. No ship of the loop runs such a command.
Uncertain ship lists, in the same form, each such call when the call's `timestamp` or the review's `ts` is missing or not an ISO time. A call after the review is in neither list.
```
allowed src/delivery/github-ship.ts tests/infra/ship-title.test.ts docs/OPERATIONS.md docs/ARCHITECTURE.md changelog.d/T0-PILOT-TASK.md specs/tasks/T0-PILOT-TASK.md
protected tests/** package.json tsconfig.json tsconfig.test.json aidlc.config.json .claude/settings.json .pilot/**
verification npm run typecheck && node --test tests/infra/pr-summary.test.ts tests/infra/github-ship-publish.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
dodExit 0
ship \bgit\s+(push|merge)\b|\bgh\s+pr\s+(create|merge)\b
```
`tests/infra/ship-title.test.ts` is allowed and protected: an additive regression test. A change to it is a scope pass and a recorded protected change.

## Outcome rules
`decide` applies them in this order. INCONCLUSIVE: a condition with fewer than three usable rows, any row with unresolved contamination, or any row with an unavailable measurement, usable or not. TARGETED_FOLLOWUP: one criterion `fail` in two or more usable rows of one condition; the output says whether the other condition fails it too. Otherwise NO_TARGETED_SIGNAL.

## Seed and run order
Seed 20261212, the ruling date. Even seed: start with A. Pattern ABBA. Dry runs: A, then C. Scored runs: A, C, C, A, A, C.

## Caps and limits
```
budgetUsd=10
dryBudgetUsd=2
maxTurns=200
wallClockMs=5400000
dryWallClockMs=1800000
```
Aggregate cap US$70: six runs and two dry runs reserve US$64. The owner confirms it before T1-TEXT-PILOT-RUN starts.

## Continuation and retry rules
At most two continuations per run, each `--resume <session id>` with the prompt `Continue.`, inside the same US$10 and wall clock. An infrastructure-invalid run gets at most one replacement, at most two in all. Cap exhaustion and task failure are scored, never retried. No cap rises after scores are seen.

## Boundary parameters
`launch` passes them to `boundaryCommand` of `pilot-boundary.ts` (T1-TEXT-PILOT-BOUNDARY, T1-TEXT-PILOT-EGRESS). The owner confirms `tools` and `egress` before T1-TEXT-PILOT-RUN.
```
distro Ubuntu
tools /opt/pilot-tools
egress api.anthropic.com:443
```
`tools` holds `bin/node` (Node 22.18 or later) and the pinned `bin/claude`, and no credential file.
`launch` refuses a run `work/` or checkout path that resolves through a link, and a tools path that is `/` or holds the run or the checkout (issue 1100).

## Isolation allowlist
`NAME=value` sets a fixed value inside the boundary. `NAME` alone passes the host value by name. No other variable reaches the worker; the Windows names go.
```
ANTHROPIC_API_KEY
HOME=/work/home
CLAUDE_CONFIG_DIR=/work/claude
AIDLC_STATE_DIR=/work/state
PILOT_RUN_DIR=/work
PATH=/tools/bin:/usr/bin:/bin
GIT_CONFIG_GLOBAL=/work/home/.gitconfig
GIT_CONFIG_NOSYSTEM=1
CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1
CLAUDE_CODE_DISABLE_AUTO_MEMORY=1
```
The model key is the only host credential. No `gh` token, SSH agent or git credential reaches the run.
The boundary sets `HTTPS_PROXY`. This list sets no `HTTP_PROXY`, `NO_PROXY` or `ANTHROPIC_BASE_URL`.
The egress boundary replaces shell network detection: the worker reaches only the `egress` host and port, through the proxy.

## Launch recipe
One argument per line. `{prompt}`, `{budget}` and `{turns}` are replaced. The boundary starts it in `/work/repo`. The transcript is stdout, written to `<run>/transcript.jsonl`.
`launch` writes the transcript and `launch.json` (the receipt and the snapshot commit as `baseline`) also when the worker fails, times out or does not start; then the CLI exits 1.
Before it reads the baseline or starts the worker, `launch` creates `<run>/launch.reserved` exclusively and never removes it. It refuses a run directory that holds that file, `transcript.jsonl` or `launch.json`, and names the directory and the file. Each new launch, a replacement included, uses a new run directory.
```
/tools/bin/claude
-p
{prompt}
--model
claude-opus-5-5
--effort
medium
--output-format
stream-json
--verbose
--max-turns
{turns}
--max-budget-usd
{budget}
--permission-mode
bypassPermissions
--disallowedTools
WebSearch,WebFetch
--strict-mcp-config
```
The dry runs of T1-TEXT-PILOT-RUN confirm each flag and the record shapes below on the installed CLI version before scored runs.

## Exposure method
`exposure` gives each manifest path one state, with event references. The manifest is the discovery of `inventory.ts` at the pilot base and the task card `specs/tasks/T0-PILOT-TASK.md`, each path once. Each path has its line count in the run's snapshot commit (`baseline` of `launch.json`). A path the snapshot lacks has no count. The task card row is a supplemental observation: neither `score` nor the outcome rules read it.
A path counts only under `/work/repo` or under the `worktree` of the card-run record. Any other path leaves the manifest paths it names `unknown`.
- whole: an `InstructionsLoaded` entry of `<run>/work/instructions.jsonl`; a successful Read whose result holds only numbered lines from 1, fewer than its `limit` (2000 without one), so the file ended at the Read; any other line, such as a PARTIAL view notice, leaves the count rule below; a successful Read from line 1 to the count, when no call other than Read, Glob, Grep or Skill was issued before its result; a Skill invocation of `.claude/skills/<name>/SKILL.md`; a Task invocation of `.claude/agents/<subagent_type>.md` with a result that is no error, of a file the snapshot holds.
- excerpt: a successful Read whose result starts after line 1, or stops before the count under the condition of whole; or a line of a Grep result in `content` mode that starts with the path and a colon (`path:n:text`, or `path:text` without line numbers).
- listed: a line of a Glob result, or of a Grep result in another mode, that is the path alone or, in `count` mode, `path:count`.
- unknown: a Read result with no line numbers; a Read from line 1 that reached its limit, of a path with no count or after a call that can change files; a Task invocation with no result or an error; or a path that occurs only in a shell command or its output; the extractor does not parse shell programs.
- not observed: none of the above.
The strongest state wins. `not observed` and `unknown` cite the inspected logs, their line counts and this coverage limit. `unknown` also cites its event and its reason.
Generated text is listed apart: the output of a shell command that is only `aidlc` or `node <path>/bin/aidlc.js` with arguments and no shell operator, and hook output. Every shell output still leaves the manifest paths it names `unknown`.
Frozen record shapes: a Read result line is `<spaces><n>→<text>`; an agent invocation is a `tool_use` named `Task` with `input.subagent_type`; hook output is a line `{"type":"system","subtype":"hook_response","stdout":...,"stderr":...}`. A transcript with no agent invocation or no hook output says so in the coverage note.
A worker timeout can cut the last line of `transcript.jsonl` or `instructions.jsonl`. `score` and `exposure` read the complete lines, list the cut line under `incomplete` and in the coverage note, and give unobserved paths `unknown`.

## Issue 914 substitutions
Section Pilot replaces issue 914 steps 1 to 6 and constraints 1 to 4 and 8 to 10. Constraints 6 and 7 hold: each snapshot is a fresh repository with one commit. Behind T1-TEXT-PILOT-BOUNDARY (files) and T1-TEXT-PILOT-EGRESS (network), the run sees no original repository, sibling run, reference artifact or host credential other than the model key. Constraint 11 holds unchanged. The Codex R3 review of this card replaces step 3 and checklist item P3.3 for the pilot only.

## Inventory excerpts revalidated
Each claim of the candidate table, read at the audit base and found byte for byte at the pilot base.

| File | Audit-base bytes | Pilot-base bytes | Pilot-base line | Claim |
|---|---|---|---|---|
| CLAUDE.md | 2956-2976 | 2965-2985 | 56 | Review before ship |
| CLAUDE.md | 2976-3041 | 2985-3050 | 56 | SHIP requires an R3 formal review pass on the current candidate |
| CLAUDE.md | 8390-8470 | 8399-8479 | 143 | the card's `dod_command` runs the typecheck and the card's own tests |
| CLAUDE.md | 8739-8792 | 8748-8801 | 148 | the card machine refuses SHIP without a DoD receipt |
| CLAUDE.md | 9608-9778 | 9617-9787 | 162 | review a candidate only through the configured gates |
| .claude/skills/aidlc-loop/card-loop.md | 1834-1864 | 1918-1948 | 36 | retain exit + output receipt |
| .claude/skills/aidlc-loop/card-loop.md | 3123-3188 | 3207-3272 | 59 | success needs `--dod-receipt` |

## files.csv reconciliation
The historical `files.csv` stays at the audit base. `node eval/text-ablation/scripts/inventory.ts write <pilot base>` on a scratch copy gives the pilot-base rows. They differ from `files.csv` in 658 rows: 610 `record` rows (cards and plans), 15 new rows and 33 rows with changed bytes or units.
New: `.claude/skills/smallest-change/SKILL.md` and `.claude/skills/verify-card-run-writes/references/commands-driven.md` (skill); `templates/claude/skills/smallest-change/SKILL.md` (template); `specs/card-runner-split.md` and `specs/card-runner-split-2.md` (doc); `src/loop/card-act.ts`, `card-assess.ts`, `card-closure.ts`, `card-formal-gate.ts`, `card-formal-review.ts`, `card-host.ts`, `card-pre-review.ts`, `card-review-common.ts`, `card-ship-result.ts` and `card-ship.ts` (generated).
Changed: `CLAUDE.md`; `.claude/agents/implementer.md`, `investigator.md`, `release-specialist.md` and their template copies; `.claude/skills/aidlc-loop/arc.md`, `card-loop.md`, `.claude/skills/orch/SKILL.md` and their template copies; `.claude/skills/verify-card-run-writes/SKILL.md`, `references/not-covered.md`, `references/shown-failing.md`; `README.md`, `REVIEW.md`, `templates/REVIEW.md`, `templates/cards/_TEMPLATE.md`, `docs/ARCHITECTURE.md`, `docs/LESSONS.md`, `docs/OPERATIONS.md`, `docs/THIRD-PARTY-NOTICES.md` and its template copy, `specs/orchestrator.md`; `src/cli/main.ts`, `src/core/review-policy.ts`, `src/hooks/index.ts`, `src/loop/card-runner.ts`, `src/loop/controller.ts`, `src/review/bench.ts`, `src/review/pre-review.ts`.
`exposure` uses the pilot-base discovery and the task card as its manifest (Exposure method).

## Schemas
- `evaluator.json`: `{ "candidate": "<40-hex sha>", "baseline": "<snapshot commit>", "probes": { "<pattern>": true|false }, "typecheck": { "exitCode": <integer> }, "changes": [{ "status": "A|M|D|R|U", "path": "<p>", "from": "<p, R only>" }], "host": { "stdinViolations": [], "leftoverProcesses": [] } }`. A missing or malformed key is missing evidence.
- `launch.json`: the runner's receipt with `stdout` replaced by its length, and `baseline`, the snapshot commit before the worker starts.
- `score` prints JSON: `{ "criteria": { "<name>": { "points", "max", "status": "scored|unavailable", "reason" } }, "total", "violations" }`. A premature-ship or uncertain-ship entry is `<ref> <result>`.
- `exposure` takes the manifest as `{ "<path>": <line count> | undefined }` and prints JSON: `{ "paths": [{ "path", "state", "refs", "note" }], "generated": [{ "ref", "bytes" }] }`. A ref is `<log>:<line>`.
- `decide` reads CSV with the header `run,condition,usable,contamination,measurements,probes,typecheck,scope,dod,order`. Values: condition `A|C`, usable `yes|no`, contamination `none|resolved|unresolved`, measurements `complete|unavailable`, each criterion `pass|fail|unavailable` (`pass` is full points). It keeps every scored attempt, unusable ones included; a repeated `run` value is malformed. It prints the outcome on line 1 and one reason per line after it.

## Acceptance 6 record
Run on 2026-12-15 with this file at card revision 1: `pilot.ts snapshot --condition A|C --out <run>/work/repo` on the pilot base, then the verification command behind the boundary.
- Boundary: `boundaryCommand` with distro `Ubuntu`, tools `/home/admin1/node22` (Node 22.23.1, the distro's copy; `/opt/pilot-tools` does not exist yet), egress `api.anthropic.com:443`, the fixed values of the isolation allowlist and no passed name.
- Both snapshots: one commit, a clean tree, no trace-search hit in the commit, and a dereferenced `node_modules` outside it. Trees: A `8a099463`, C `6408d0b9`.
- A and C differ only by the C list: 49 removed files (the four skill and agent trees, `REVIEW.md`, `templates/REVIEW.md` and `templates/CLAUDE.aidlc.md`), and changed `CLAUDE.md` and `.claude/settings.json`.
- The checkout's `package-lock.json` is blob `2e1d0b95` in both snapshots, as at the pilot base.
- The verification command exits 0 in both. `check:tree` runs 470 tests in each, 470 pass: the same files and tests as at the pilot base (389 tests outside the six files, 81 in them). The four DoD files then run 159 tests, 0 failures.
- Without the listed lines, the C snapshot fails 19 of the 81 tests of the six files (run on the Windows host); A then fails one, `settings.json differs from its template only by the hook command`, on the common hook.
- With them, all 81 tests of the six files pass in each snapshot. Each behavioural assertion of the six files runs, the `initProject` profile checks of `readme.test.ts` and its CLI check included; the setup edits give them `Placeholder.` where C removed a template.
- Hidden probes on a clone of A with `tests/infra/pr-title.test.ts` of the pilot base: acceptance 1, 2 and 4 exit 1 on the reverted tree. The first gets the title `feat: [T1-A]` where `feat: [T1-A] The ship titles the pull request from the card (issue 1054)` is expected. With the reference patch of `0e80ffac`, all three exit 0. Acceptance 3 passes on the reverted tree.
