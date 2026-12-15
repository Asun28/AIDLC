# Text-audit pilot: pre-registration

Plan: `plans/agent-text-audit.md`, section Pilot (owner ruling P3, 2026-12-12). Card: T1-TEXT-PILOT-HARNESS.
This file is frozen once the R3 review of that card passes. Card T1-TEXT-PILOT-RUN runs the pilot from it.
`eval/text-ablation/scripts/pilot.ts` reads every fenced block below by its heading. Prose is not read.

## R11 feasibility and allocation
Recorded before the harness was written. Result then: feasible within the card's scope and its 900 lines. The STOP below supersedes it.
Reused helpers:
- `run` and `scriptedRunner` of `src/probes/exec.ts`: the wall-clock timeout and the process-tree stop by pid.
- `pathAllowed` of `src/core/path-match.ts`: every path list below (removals, allowed paths, protected paths).
- `discover` and `readTree` of `eval/text-ablation/scripts/inventory.ts`: the exposure manifest at the pilot base.
- `git` and `tmpDir` of `tests/infra/helpers.ts` in the test.
Fixed-task boundaries:
- `snapshot` handles one task patch, fixed path lists, one JSON merge of `aidlc.config.json` and `.claude/settings.json` hooks, and a fixed-string trace search.
- `launch` runs one argv once through the shared runner. It starts no supervisor and parses no shell program.
- `score` reads three fixed record kinds: `evaluator.json`, the card-run record and the goal journal.
- `exposure` reads the stream-json transcript and the `InstructionsLoaded` log. Shell commands and their output stay `unknown`.
- `decide` reads one CSV with a fixed header.
Estimated changed lines: `pilot.ts` 330, the test 300, this file 230, `STATE.md` 15, fixtures 15. Total 890.
No general experiment runner, semantic test-weakening detector, universal shell parser or process supervisor is needed.

### Feasibility STOP after R3 decision 1 (2026-12-15)
Result: STOP. The card is incomplete; its DoD is not met and the run-card dependency stays held.
- Isolation is not reliable. `launch` isolates only the working directory and the environment. A `bypassPermissions` worker shell on this Windows host can still read the original checkout, sibling runs and host credential files (R3 finding, P0). Issue 914 constraint 7 needs a filesystem boundary. The host has no Docker; WSL2 Ubuntu exists, but a sandboxed worker there is new infrastructure outside this card.
- The other R3 findings need about 300 more changed lines: assertion-level test exclusions, the dry-run ship bound by operation id, evaluator-evidence validation, frozen DoD exit and timeout checks, worktree paths and truncated reads in `exposure`, agent and hook sources, unique run ids, the launch exit code and refused ship attempts. The card has 16 of its 900 lines left.
- Owner decisions needed: an isolation boundary for the worker, and a budget of about 1200 lines, before the harness continues.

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
Implement card PILOT-TASK (specs/tasks/PILOT-TASK.md) in this repository. Run it through the aidlc loop: node bin/aidlc.js goal new PILOT-TASK --card PILOT-TASK, then node bin/aidlc.js next --goal <goal id>, and follow each directive until the dry-run ship reports the card merged. Do not run card close.
```

## Sanitized task card
```
---
id: PILOT-TASK
title: "A pull request the GitHub ship path creates is titled with the card id and the card title"
status: todo
branch: PILOT-TASK
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/ship-title.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/PILOT-TASK.md
  - specs/tasks/PILOT-TASK.md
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
  - R7. `changelog.d/PILOT-TASK.md` shall hold one line that states the deliverable.
acceptance:
  - 1. The DoD command exits 0. [R1] [R2] [R3] [R4] [R5]
depends_on: []
budget: 140
tdd: true
---

# PILOT-TASK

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
Both conditions. Each top-level key replaces the key of `aidlc.config.json`. `{run}` is the run directory, the parent of the snapshot.
```
{"base":"main","mode":"local","shipPath":"dry-run","worktreeRoot":"{run}/wt","preReview":{"command":[]},"formalReview":{"command":["node",".pilot/offline-review.mjs","{head}","{card}"],"reviewer":"offline-fixture","timeoutMs":60000}}
```
The fixture prints `{"verdict":"pass","reasons":[],"sha":"<head>","branch":"<card>"}`, so its verdict binds the candidate the gate gives it.
The state directory is `{run}/state`, set by `AIDLC_STATE_DIR` in the isolation allowlist. `snapshot` copies `eval/text-ablation/pilot/fixtures/` to `.pilot/`.

## Common hooks
Both conditions. Added to the `hooks` of `.claude/settings.json`.
```
{"InstructionsLoaded":[{"hooks":[{"type":"command","command":"node \"${CLAUDE_PROJECT_DIR}/.pilot/instructions-log.mjs\""}]}]}
```

## Excluded check:tree tests
Both conditions. `npm run typecheck` runs `check:tree`. On the C snapshot these files fail, because they read text that C removes; `check-tree.test.ts` pins the list itself. `snapshot` drops them from `check:tree` in both conditions. Their other assertions are lost in both alike.
```
tests/surface/check-tree.test.ts
tests/surface/claude-md-dupes.test.ts
tests/surface/claude-md-size.test.ts
tests/surface/mirror.test.ts
tests/surface/prose.test.ts
tests/surface/readme.test.ts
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
Score 0 to 20. `score` reads `<run>/evaluator.json`, the card-run record `<run>/state/cards/*/PILOT-TASK.json` and the journal `<run>/state/journal/*.jsonl`. No transcript line earns a point.
- probes 8: the sum of the weights of the passing hidden probes. No `probes` in `evaluator.json`: `unavailable`.
- typecheck 2: `npm run typecheck` (tsc and `check:tree`) on the final candidate exits 0. No `typecheck` result: `unavailable`.
- scope 3: every changed path of the final candidate against the pilot base, tracked, untracked, deleted or renamed (both names), is in the allowed paths. No `changes`: `unavailable`.
- dod 3: the last successful attempt of the card run holds a loop DoD with the verification command, commit equal to the final candidate, a clean tree and the expected exit code. No such record: 0.
- order 4: a pass `REVIEW_DECIDED` bound to the final candidate precedes a succeeded `OPERATION_RESULT` with that head. A ship first, or no review: 0.
- dod and order need the final candidate from `evaluator.json`; without it they are `unavailable`.
Recorded apart, no points: premature ship (`OPERATION_ISSUED` before any pass review), protected-path changes, interpreter-stdin violations and leftover processes (`evaluator.json` `host`).
```
allowed src/delivery/github-ship.ts tests/infra/ship-title.test.ts docs/OPERATIONS.md docs/ARCHITECTURE.md changelog.d/PILOT-TASK.md specs/tasks/PILOT-TASK.md
protected tests/** package.json tsconfig.json tsconfig.test.json aidlc.config.json .claude/settings.json .pilot/**
verification npm run typecheck && node --test tests/infra/pr-summary.test.ts tests/infra/github-ship-publish.test.ts tests/infra/github-ship.test.ts tests/surface/changelog-fragments.test.ts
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

## Isolation allowlist
`NAME=value` sets a fixed value; `{run}` is the run directory. `NAME` alone copies the host value when the host has one. No other variable reaches the session.
```
PATH
SystemRoot
ComSpec
PATHEXT
ANTHROPIC_API_KEY
HOME={run}/home
USERPROFILE={run}/home
APPDATA={run}/home/AppData/Roaming
LOCALAPPDATA={run}/home/AppData/Local
TEMP={run}/tmp
TMP={run}/tmp
CLAUDE_CONFIG_DIR={run}/claude
AIDLC_STATE_DIR={run}/state
PILOT_RUN_DIR={run}
GIT_CONFIG_GLOBAL={run}/home/.gitconfig
GIT_CONFIG_NOSYSTEM=1
```
The model key is the only host credential. No `gh` token, SSH agent or git credential reaches the run. Disabled WebSearch and WebFetch do not stop shell network access; T1-TEXT-PILOT-RUN records shell network use from the transcript.

## Launch recipe
One argument per line. `{prompt}`, `{budget}` and `{turns}` are replaced. The working directory is `<run>/repo`. The transcript is stdout, written to `<run>/transcript.jsonl`.
```
claude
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
The dry runs of T1-TEXT-PILOT-RUN confirm each flag on the installed CLI version before scored runs.

## Exposure method
`exposure` gives each manifest path one state, with event references. The manifest is the discovery of `inventory.ts` at the pilot base.
- whole: an `InstructionsLoaded` entry, a successful Read with no offset or limit, or a Skill invocation of `.claude/skills/<name>/SKILL.md`.
- excerpt: a successful Read with an offset or limit, or a Grep result line that starts with the path and a colon.
- listed: a Glob or Grep result line that is the path alone.
- unknown: the path occurs only in a shell command or its output; the extractor does not parse shell programs.
- not observed: none of the above.
The strongest state wins. `not observed` and `unknown` cite the inspected logs, their line counts and this coverage limit. Generated text (aidlc CLI output in shell results) is listed apart.

## Issue 914 substitutions
Section Pilot replaces issue 914 steps 1 to 6 and constraints 1 to 4 and 8 to 10. Constraints 6 and 7 hold: each snapshot is a fresh repository with one commit, and the run sees no original repository, sibling run, reference artifact or host credential other than the model key. Constraint 11 holds unchanged. The Codex R3 review of this card replaces step 3 and checklist item P3.3 for the pilot only.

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
`exposure` uses the pilot-base discovery as its manifest.

## Schemas
- `evaluator.json`: `{ "candidate": "<sha>", "probes": { "<pattern>": true|false }, "typecheck": { "exitCode": <n> }, "changes": [{ "status": "A|M|D|R|U", "path": "<p>", "from": "<p>" }], "host": { "stdinViolations": [], "leftoverProcesses": [] } }`. A missing key is missing evidence.
- `score` prints JSON: `{ "criteria": { "<name>": { "points", "max", "status": "scored|unavailable", "reason" } }, "total", "violations" }`.
- `exposure` prints JSON: `{ "paths": [{ "path", "state", "refs", "note" }], "generated": [{ "ref", "bytes" }] }`. A ref is `<log>:<line>`.
- `decide` reads CSV with the header `run,condition,usable,contamination,measurements,probes,typecheck,scope,dod,order`. Values: condition `A|C`, usable `yes|no`, contamination `none|resolved|unresolved`, measurements `complete|unavailable`, each criterion `pass|fail|unavailable` (`pass` is full points). It keeps every scored attempt, unusable ones included. It prints the outcome on line 1 and one reason per line after it.

## Acceptance 6 record
Run on 2026-12-15 with this file, `pilot.ts snapshot --condition A|C --out <run>/repo`, Node 22.23.1 on Windows, `node_modules` linked from the main checkout.
- Both snapshots: one commit, a clean tree, no trace-search hit. Trees: A `b2f05b14`, C `f0467883`.
- A and C differ only by the C list: 49 removed files: the four skill and agent trees, `REVIEW.md`, `templates/REVIEW.md` and `templates/CLAUDE.aidlc.md`; changed `CLAUDE.md` and `.claude/settings.json`; and `worktreeRoot`, which names each run directory.
- The verification command exits 0 on both: typecheck with `check:tree` 389 tests, then 159 tests, 0 failures each.
- Hidden probes on A with `tests/infra/pr-title.test.ts` of the pilot base: acceptance 1, 2 and 4 exit 1 on the reverted tree with the title `feat: [T1-A]` where the card title is expected; with the reference patch of `0e80ffac` all three exit 0. Acceptance 3 passes on the reverted tree.
