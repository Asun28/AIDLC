---
id: T0-R3-ASTRA63-CONFIG
title: "This repository runs R3, the base-sync reviewer and `aidlc orch agree` on Codex `gpt-6.3-astra`, and Claude Opus 5.5 stays the R3 fallback (issue 1056, card 1 of 2)"
status: todo
branch: T0-R3-ASTRA63-CONFIG
worktree: D:\wt\AIDLC\T0-R3-ASTRA63-CONFIG
allow_paths:
  - aidlc.config.json
  - docs/OPERATIONS.md
  - CLAUDE.md
  - src/review/pre-review.ts
  - tests/surface/config.test.ts
  - tests/surface/orch-cli.test.ts
  - tests/scenarios/base-sync-review.test.ts
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - changelog.d/T0-R3-ASTRA63-CONFIG.md
  - specs/tasks/T0-R3-ASTRA63-CONFIG.md
dod_command: npm run typecheck && node --test tests/surface/config.test.ts tests/scenarios/base-sync-review.test.ts tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc.config.json` shall name `gpt-6.3-astra` after `-m` in `formalReview.command`, `formalReview.baseSync.command` and `orch.agree.command`, and keep every other argument, reviewer name, timeout and effort of the three.
  - R2. `formalReview.fallback` of `aidlc.config.json` shall stay the headless Claude Opus 5.5 reviewer, unchanged.
  - R3. `docs/OPERATIONS.md`, `CLAUDE.md` and the header comment of `src/review/pre-review.ts` shall name Codex `gpt-6.3-astra` wherever they name the model of this repository's R3, base-sync reviewer or agreement command.
  - R4. The T0-R3-CODEX-ASTRA entry of `CHANGELOG.md` shall stay as written.
  - R5. `changelog.d/T0-R3-ASTRA63-CONFIG.md` shall hold one line that states the move to `gpt-6.3-astra` and the kept fallback.
acceptance:
  - 1. The tests `aidlc.config.json runs R3 on a read-only Codex gpt-6.3-astra at medium effort [T0-R3-ASTRA63-CONFIG R1]`, the base-sync repository test of `tests/surface/config.test.ts` and `repository config` of `tests/surface/orch-cli.test.ts` pass. [R1] [dod arm 2]
  - 2. The fallback test `... as the fallback, with its effort policy [T0-R3-CODEX-ASTRA R2]` passes, unchanged. [R2] [dod arm 2]
  - 3. The renamed doc test `... CHANGELOG.md keeps the gpt-6-astra entry [T0-R3-ASTRA63-CONFIG R3]` and base-sync `acceptance 6` pass. [R3] [R4] [dod arm 2]
  - 4. Reviewer-verified against the diff: the Agreement sentence of `docs/OPERATIONS.md` names `gpt-6.3-astra`. In the five changed guide lines, `gpt-6-astra` remains only in the history clause of the `gpt-6-sol` sentence. [R3]
  - 5. Reviewer-verified against the diff: the changelog line states R5. [R5]
  - 6. RED on the base with the test change alone: the five tests of the RED section fail at the assertions that name `gpt-6.3-astra`, not at module load. Attempt evidence holds the raw TAP. [R1] [R3]
  - 7. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names, and M8 passes as the table says. [R1] [R2] [R3] [R4]
  - 8. The typecheck is clean, `check:tree` included, so `tests/surface/test-audit.test.ts` finds the renamed test under its audit row. [dod arm 1]
depends_on: []
budget: 54
tdd: true
sweep: "grep -rn 'gpt-6-astra' --exclude-dir=node_modules on 0b02eb16. Current, changed here: aidlc.config.json:103, :151, :176; docs/OPERATIONS.md:719, :734, :743, :749, :1147; CLAUDE.md:60; src/review/pre-review.ts:5; their pins in tests/surface/config.test.ts:98, :101, :126, :131, :133, :135, :141, :142, :262, :264, tests/surface/orch-cli.test.ts:512 and tests/scenarios/base-sync-review.test.ts:283; and the audit row that names the renamed test, docs/reliability/test-audit.json:918 and test-audit.md:293. Historical, kept: CHANGELOG.md:370 and :374 with their pins config.test.ts:146 and base-sync-review.test.ts:287; bench/outcome/prices.json:6, README.md:100 and summary.json (card T0-R3-ASTRA63-PRICE-EVIDENCE prices the new model); the other docs/reliability/ records; intent/, plans/ and specs/ text; eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-01.csv:58, which reads CLAUDE.md at its audit base commit. tests/core/roles.test.ts:155 is a resolveRoleProfile fixture, not this repository's config. templates/, .claude/, README.md, REVIEW.md and docs/ARCHITECTURE.md name no Codex model."
forbid:
  - "a change to `formalReview.fallback`, or to any reviewer's read-only flags, effort, timeout or reviewer name"
  - "a change to `CHANGELOG.md`, or to a record under `docs/reliability/` other than the audit row of the renamed test"
  - "a change to the code of `src/`: only the header comment of `src/review/pre-review.ts` changes"
non_goals:
  - "pricing of `gpt-6.3-astra`: card T0-R3-ASTRA63-PRICE-EVIDENCE"
  - "`templates/aidlc.config.json` and the defaults of `src/config.ts`: they name no Codex model"
  - "records that name the model a past run used: CHANGELOG.md, docs/reliability/, bench/outcome/summary.json, intent/, plans/, specs/"
  - "the R2 reviewer: `preReview.command` stays empty"
hygiene: "Issue 1056. Owner decision recorded in the issue comment of 2026-12-20T07:05:42Z (session of 2026-12-20 about 07:00Z): accept Codex's solution `### #1056` of `_local/orch-2026-12-19/solutions/answer-A1.txt`, move R3 to gpt-6.3-astra and keep the current fallback. Model check on 2026-12-20T23:24Z, Codex CLI 0.179.0: `codex exec -m gpt-6.3-astra --sandbox read-only` printed `model: gpt-6.3-astra` and answered, exit 0. The R3 argv with `-c model_reasoning_effort=medium` and `--output-schema` on the materialised verdict schema returned a schema-valid pass document, exit 0. Prototype on 0b02eb16: 49 lines outside the card file. Budget 54 is about 110% of 49."
doc_sync: "docs/OPERATIONS.md (Formal review (R3) as a command, the base-sync paragraph and Orchestrator, Agreement) and CLAUDE.md name the new model. docs/ARCHITECTURE.md and README.md name no Codex model."
---

# T0-R3-ASTRA63-CONFIG

Issue: 1056

## Deliverable
This repository's R3, base-sync reviewer and `aidlc orch agree` run Codex `gpt-6.3-astra`, and Claude Opus 5.5 stays the R3 fallback. The current reviewer documentation and the tests that pin the configuration follow. History records keep `gpt-6-astra`.

## Authority
The owner accepted Codex's solution for issue 1056 in the session of 2026-12-20 about 07:00Z: "#1056 move R3 to gpt-6.3-astra, keeping the current fallback". The issue comment of 2026-12-20T07:05:42Z records it. The solution is `### #1056` of `_local/orch-2026-12-19/solutions/answer-A1.txt`. This card is card 1 of 2; card T0-R3-ASTRA63-PRICE-EVIDENCE follows it.

## Which configuration R3 reads
The CLI reads `aidlc.config.json` from the main checkout: `loadProjectConfig(repo.mainRoot)` in `src/cli/main.ts:86`. So this card's own R3 runs main's configured primary, Codex `gpt-6-astra`, or its Opus 5.5 fallback during a Codex quota hold. The candidate does not choose its own reviewer.

The tests prove the configured argv. They do not prove a run. The first R3 run on `gpt-6.3-astra` is the first primary R3 decision after this card merges and the lane fast-forwards the main checkout. A fallback decision during a quota hold is not one. Card T0-R3-ASTRA63-PRICE-EVIDENCE depends on this card. It quotes such a run, with its verdict and model identity.

## Design
Five lines of `docs/OPERATIONS.md` change, by line on 0b02eb16:

| Line | Section | Change |
|---|---|---|
| 719 | Formal review (R3) as a command | "R3 is Codex `gpt-6.3-astra` ... (cards T0-R3-CODEX-ASTRA and T0-R3-ASTRA63-CONFIG);" |
| 734 | the JSON example | `"-m", "gpt-6.3-astra"` |
| 743 | the `gpt-6-sol` sentence | its end reads "so R3 ran on `gpt-6-astra` and runs on `gpt-6.3-astra` from card T0-R3-ASTRA63-CONFIG." |
| 749 | Base-sync decision | `codex exec -m gpt-6.3-astra -c model_reasoning_effort={effort}` |
| 1147 | Orchestrator, Agreement | "This repository sets a read-only `codex exec` on `gpt-6.3-astra` with a 20-minute timeout." |

The clause "To run R3 without Codex again" of line 743 does not change. The inventory drafts of issue 1342 quote it as `keep`. No other inventory passage falls on the five lines.

`CLAUDE.md:60` and `src/review/pre-review.ts:5` name `gpt-6.3-astra`. Line 60 is outside the section that `templates/CLAUDE.aidlc.md` mirrors.

Three test names hold the model, so they change. The doc test becomes "docs/OPERATIONS.md, CLAUDE.md and the pre-review header name Codex gpt-6.3-astra as the R3 reviewer and Opus 5.5 as its fallback; CHANGELOG.md keeps the gpt-6-astra entry [T0-R3-ASTRA63-CONFIG R3]". `docs/reliability/test-audit.json:918` and `test-audit.md:293` name that test, so their `test` cell takes the new name. The row's other cells do not change. The test keeps its `CHANGELOG.md` assertions unchanged.

No test pins the Agreement sentence today. This card adds none, so acceptance 4 is reviewer-verified.

## RED
The RED commit changes the three test files and the two audit rows only. Each file loads. These five tests fail at their first assertion, an `assert.deepEqual` or `assert.ok` that names `gpt-6.3-astra`:
- `aidlc.config.json runs R3 on a read-only Codex gpt-6.3-astra at medium effort [T0-R3-ASTRA63-CONFIG R1]`
- the renamed doc test, at its first OPERATIONS sentence
- `aidlc.config.json names Codex gpt-6.3-astra at {effort} ... [R1] [T0-R3-ASTRA63-CONFIG R1]`
- base-sync `acceptance 6`, at the base-sync sentence
- `repository config` of `tests/surface/orch-cli.test.ts`

`tests/surface/test-audit.test.ts` passes on RED, since the audit rows move with the rename. No stand-in is needed.

## Mutants
Each is applied alone to the prototype.

| Id | Change | Fails |
|---|---|---|
| M1 | `formalReview.command` names `gpt-6-astra` | R1 repository test |
| M2 | `formalReview.baseSync.command` names `gpt-6-astra` | base-sync repository test |
| M3 | `orch.agree.command` names `gpt-6-astra` | `repository config` |
| M4 | OPERATIONS line 719 names `gpt-6-astra` | renamed doc test |
| M5 | the OPERATIONS JSON example names `gpt-6-astra` | renamed doc test |
| M6 | line 743 ends "so R3 runs on `gpt-6-astra`." | renamed doc test |
| M7 | the base-sync sentence names `gpt-6-astra` | base-sync `acceptance 6` |
| M8 | the Agreement sentence names `gpt-6-astra` | none: reviewer-verified (acceptance 4) |
| M9 | `CLAUDE.md` names `gpt-6-astra` | renamed doc test |
| M10 | the pre-review header names `gpt-6-astra` | renamed doc test |
| M11 | the fallback model becomes `claude-opus-5-6` | fallback test (R2) |
| M12 | the T0-R3-CODEX-ASTRA CHANGELOG entry names `gpt-6.3-astra` | renamed doc test |

## Size
The prototype changes 49 lines outside this file by `git diff --numstat`: the config 6, the guide 10, `CLAUDE.md` 2, the header 2, the config test 20, the orch test 2, the base-sync test 2, the audit rows 4 and the changelog line 1. The card is registered on main first, so the PR changes this file by run records only. That leaves 50 lines for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/config.test.ts tests/scenarios/base-sync-review.test.ts tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 and 8 pass. On the base with the test change alone, the five tests of the RED section fail at their assertions.

## Draft evidence
In `_local/orch-2026-12-19/issue-1056/`, on 0b02eb16: `model-check.log` and `model-check.answer.txt` (the trivial run on `gpt-6.3-astra`), `schema-check.log` and `schema-check.answer.txt` (the R3 argv with the verdict schema), `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (M1 to M12, by `tools/mutants.mjs`), `proto.diff`, `numstat.txt`, `impact.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
This repository runs R3, the base-sync reviewer and `aidlc orch agree` on Codex `gpt-6.3-astra`. Claude Opus 5.5 stays the R3 fallback.
### Why / Intent
Issue 1056: the owner accepted the move to `gpt-6.3-astra` and kept the fallback. Pricing of the new model is card T0-R3-ASTRA63-PRICE-EVIDENCE.
### How / Behaviour
Read `aidlc.config.json` first: `-m` names `gpt-6.3-astra` in three command arrays. Then `docs/OPERATIONS.md`, `CLAUDE.md` and the `src/review/pre-review.ts` header.
### System impact
CLI/API/state compatibility: no key or schema changes; only three model arguments change.
Performance and resource lifetime: Not applicable: the same `codex exec` process runs.
Concurrency and locking: Not applicable: no lock changes.
### Security
Permissions and trust boundaries: unchanged; each command keeps `--sandbox read-only`.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none written.
Dependency changes: none.
### Tests and review
Five configuration and doc tests pin `gpt-6.3-astra`; the fallback test stays unchanged.
Failure cases: twelve mutants, each restoring `gpt-6-astra` in one place; eleven fail a named test.
Evidence and verification limits: DoD exit 0 on Windows. The tests check the argv, not a run; the first R3 on the new model runs after merge.
### Risk
Low: configuration and text only.
Failure and detection: a refused model gives an R3 run with no verdict, which never passes; `aidlc review r3` reports it.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-R3-ASTRA63-CONFIG, goal g-20261221012059-162e9c, issue 1056.
### Docs
`docs/OPERATIONS.md` (R3 as a command, base-sync, Agreement), `CLAUDE.md`, `changelog.d/T0-R3-ASTRA63-CONFIG.md`.

## Attempt evidence
RED: commit 076ce047 on 2ec85548; five tests fail at assertions naming `gpt-6.3-astra` (148 pass, 5 fail); `test-audit.test.ts` passes. Guard sweep: the change adds no guard, only data and text. Raw TAP from D:/Projects/AIDLC/_local/lanes/T0-R3-ASTRA63-CONFIG/red.tap, each test line joined with its YAML diagnostics after `|`:
```
not ok 5 - acceptance 6: docs/OPERATIONS.md and the CHANGELOG Unreleased section state when a base-sync decision runs, who runs it and what its outcomes do | failureType: 'testCodeFailure', code: 'ERR_ASSERTION', stack base-sync-review.test.ts:285:47, error: 'docs/OPERATIONS.md states: ... this repository configures Codex (`codex exec -m gpt-6.3-astra -c model_reasoning_effort={effort}`, ...'
not ok 2 - aidlc.config.json runs R3 on a read-only Codex gpt-6.3-astra at medium effort [T0-R3-ASTRA63-CONFIG R1] | failureType: 'testCodeFailure', code: 'ERR_ASSERTION', stack config.test.ts:101:12, + actual 'gpt-6-astra', - expected 'gpt-6.3-astra'
not ok 4 - docs/OPERATIONS.md, CLAUDE.md and the pre-review header name Codex gpt-6.3-astra as the R3 reviewer and Opus 5.5 as its fallback; CHANGELOG.md keeps the gpt-6-astra entry [T0-R3-ASTRA63-CONFIG R3] | failureType: 'testCodeFailure', code: 'ERR_ASSERTION', stack config.test.ts:139:49, error: 'docs/OPERATIONS.md states: In this repository R3 is Codex `gpt-6.3-astra` in a read-only sandbox ...'
not ok 3 - aidlc.config.json names Codex gpt-6.3-astra at {effort} with effort default medium as the base-sync reviewer codex-base-sync; the template has none [R1] [T0-R3-ASTRA63-CONFIG R1] | failureType: 'testCodeFailure', code: 'ERR_ASSERTION', stack config.test.ts:264:12, + actual 'gpt-6-astra', - expected 'gpt-6.3-astra'
not ok 105 - repository config | failureType: 'testCodeFailure', code: 'ERR_ASSERTION', stack orch-cli.test.ts:513:10, + actual 'gpt-6-astra', - expected 'gpt-6.3-astra' in orch.agree.command
```
| Item | Proof | Result |
|---|---|---|
| 1 | `config.test.ts` R1 and base-sync repository tests; `orch-cli.test.ts` `repository config` | pass |
| 2 | `config.test.ts` fallback test `[T0-R3-CODEX-ASTRA R2]`, no line changed | pass |
| 3 | renamed doc test; `base-sync-review.test.ts` `acceptance 6` | pass |
| 4 | Agreement sentence of `docs/OPERATIONS.md`; `gpt-6-astra` left only in line 743's history clause | reviewer |
| 5 | `changelog.d/T0-R3-ASTRA63-CONFIG.md` | reviewer |
| 6 | RED above | fail as expected |
| 7 | `tools/mutants.mjs` of the draft evidence: M1 to M7 and M9 to M12 each fail the named test; M8 passes | as the table says |
| 8 | `npm run typecheck` with `check:tree`; `test-audit.test.ts` 8/8 | pass; DoD exit 0, 476 and 153 tests pass, 0 fail |
