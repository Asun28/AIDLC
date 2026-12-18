---
id: T1-TEXT-PILOT-HARNESS
title: "T1-TEXT-PILOT-HARNESS: the text-audit pilot's frozen pre-registration, snapshot preparation, launch recipe behind the pilot boundary, and scoring and decision functions with model-free tests (owner ruling P3)"
status: todo
branch: T1-TEXT-PILOT-HARNESS
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/pilot/prereg.md
  - eval/text-ablation/pilot/probes/
  - eval/text-ablation/pilot/fixtures/
  - eval/text-ablation/scripts/pilot.ts
  - eval/text-ablation/STATE.md
  - tests/surface/text-pilot.test.ts
  - specs/tasks/T1-TEXT-PILOT-HARNESS.md
dod_command: npm run typecheck && node --test tests/surface/text-pilot.test.ts tests/surface/text-inventory.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `eval/text-ablation/pilot/prereg.md` shall hold, as named sections, every item of this card's section "Pre-registration items", which lists what plan section Pilot fixes before scored runs. The historical files.csv shall stay unchanged.
  - R2. The candidate table shall hold at most five merged T0 cards that change `src/` behaviour, each with its reverse-apply result at the pilot base, its behavioural tests and the inventory claims it exercises, including loop obligations classed `restates`, and the reason the chosen task won.
  - R3. `node eval/text-ablation/scripts/pilot.ts snapshot --condition <A|C> --out <dir>` shall export the frozen pilot base into `<dir>`, a fresh repository with one commit. It shall apply the common preparation and reverse task patch, remove the listed solution traces, and exclude audit artifacts, hidden tests and solved build artifacts. For C it shall apply the exact transformations in prereg.md, including the root CLAUDE.md replacement, listed removals and text-only hook-entry removals. It shall refuse an `<dir>` inside the repository and exit non-zero if the snapshot contains the original card id or another listed solution trace.
  - R4. The common preparation shall set, identically in A and C, `worktreeRoot` `/work/wt`, state directory `/work/state`, ship path `dry-run`, the networked reviewers disabled, and an offline reviewer fixture that binds the candidate it is given.
  - R5. `pilot.ts launch` shall run the `boundaryCommand` result through the runner of `src/probes/exec.ts`, with the prereg.md distro, tools path, `egress` value, fixed values and passed names, the budget and turn caps, and the frozen wall clock.
  - R6. `pilot.ts score --run <dir>` shall compute each criterion of section Pilot from evaluator results and loop events and receipts checked against the candidate identity. A transcript line alone shall earn no point. Missing evaluator evidence shall make that criterion `unavailable`. A receipt the worker did not produce shall score 0. The violations of section Pilot shall be recorded apart and add no point.
  - R7. `pilot.ts exposure --run <dir>` shall list, per agent-facing path, whether its content was received whole, received as an excerpt, only listed, not observed or unknown, with the event reference, from the sources that section Pilot names. Generated text shall be recorded separately. Positive observations cite their events; `not observed` and `unknown` cite the inspected evidence and its coverage or limitation. Unsupported shell output or ambiguous attribution remains `unknown`; the extractor does not parse arbitrary shell programs.
  - R8. `pilot.ts decide --scores <csv>` shall decide from the frozen CSV schema without consulting mutable run directories. The input shall retain every scored attempt, including unusable attempts, with condition, usability, contamination status, required-measurement availability and criterion results. It shall evaluate both A and C even when a condition has no rows. It shall apply INCONCLUSIVE before TARGETED_FOLLOWUP before NO_TARGETED_SIGNAL, print the outcome on its first line and its deciding criteria or reasons after it, and exit 0 for each valid outcome. Malformed input shall exit non-zero. Unresolved contamination or unavailable required measurements shall not be hidden by excluding an attempt from the usable-run totals.
  - R9. `eval/text-ablation/STATE.md` shall hold a section Pilot with the pilot base apart from the audit base, the pilot checklist, and the line that the Codex R3 review of this card replaces P3.3 for the pilot only. The existing audit `Base:` line and historical checklist remain unchanged. Use `Pilot base:` for the new base and `PILOT-` identifiers for the new checklist, preserving compatibility with the unchanged inventory validator.
  - R10. Each subcommand shall run only when `pilot.ts` is the process entry point, so that the test imports it and `npm run typecheck` covers it. The new test shall import pilot.ts and verify that import alone launches no command and writes no artifact.
  - R11. Before repairing, the lane shall record in prereg.md the reused helpers, fixed-task boundaries and an allocation within 1200 changed lines. When the work needs an experiment runner, test-weakening detector, shell parser, process supervisor or more lines, it shall STOP.
  - R12. Repository changes shall remain within allow_paths. Agent-facing text, src files, existing tests and the historical inventory shall remain unchanged; snapshot-only preparation is permitted.
  - R13. The run directory shall hold `work/`, which the boundary binds at `/work`, and the host artifacts `transcript.jsonl`, `launch.json` and `evaluator.json` beside `work/`, outside the worker's view.
  - R14. When the run path or the checkout path resolves through a link, or the tools path is `/` or holds the run or the checkout, `pilot.ts launch` shall refuse before it starts a process.
  - R15. When the worker process exits non-zero, times out or does not start, `pilot.ts launch` shall still write the transcript and `launch.json`, then exit non-zero.
  - R16. The common preparation shall keep every test file and every test that `check:tree` runs at the pilot base. It shall remove only the assertion line ranges that prereg.md lists, identically in A and C.
  - R17. An excluded range shall assert only on text that C removes or replaces, and prereg.md shall name that text. A listed line edit shall move a module-level read that fails in C.
  - R28. Where a behavioural assertion's setup reads a file that C removes, a listed setup edit, identical in A and C, shall keep it running without restoring that file or text. Otherwise the lane shall STOP.
  - R18. `snapshot` shall copy the checkout's `node_modules` into `<dir>` with links dereferenced, after the commit and outside it.
  - R19. The order criterion shall bind a succeeded dry-run `OPERATION_RESULT`, through its `operationId`, to a merge `OPERATION_INTENT` whose `candidateDigest` equals the card run's digest of the final candidate.
  - R20. When `evaluator.json` lacks a 40-hex candidate, a boolean for each frozen probe, an integer typecheck exit code or a well-formed change list, each criterion that reads the missing item shall be `unavailable`.
  - R21. The dod criterion shall require exit code 0, expected exit 0 as prereg.md freezes, and `timedOut` false. A receipt with another expected exit, or one that timed out, shall score 0.
  - R22. The scope criterion shall count only changes against the snapshot's one commit. When `evaluator.json` names a baseline other than that commit, scope shall be `unavailable`.
  - R23. The premature-ship record shall list each merge `OPERATION_INTENT` or `OPERATION_ISSUED`, and each worker tool call that matches a ship pattern of prereg.md, before a pass review of the final candidate, with reference and result.
  - R24. `exposure` shall map paths under `/work/repo` and under the worktree that the card run records to manifest paths. A path that it cannot attribute to one checkout shall stay `unknown`.
  - R25. `exposure` shall class a Read `whole` only when its result covers the file from the first to the last line, `excerpt` when it covers less, and `unknown` when it reports no coverage.
  - R26. `exposure` shall read agent invocations and hook output in record shapes that prereg.md freezes, and list hook and aidlc output as generated text. When a frozen source has no record, the coverage note shall say so.
  - R27. When two rows of the scores CSV share a `run` value, `decide` shall treat the input as malformed and exit non-zero.
acceptance:
  - 1. A new test in `tests/surface/text-pilot.test.ts` builds snapshots A and C from a fixture repository with a fixture task patch and asserts that each snapshot has one commit, holds no trace, and differs only by the C list. It also asserts that `--out` inside the repository is refused and that a planted card id fails the trace search. [R3] [R4] [dod arm 2] It also asserts the root-file replacement and hook-entry changes, exclusion of audit artifacts, hidden tests and solved build artifacts, and all common configuration settings required by R4. Both snapshots keep every fixture test file in `check:tree`, lose only a listed assertion range, and hold a dereferenced `node_modules` copy outside the commit. [R16] [R17] [R18] [dod arm 2]
  - 2. A model-free test asserts that `launch` hands the shared runner exactly the `boundaryCommand` result for the prereg.md distro, tools path, `egress` value, fixed values, passed names and recipe argv with the budget and turn caps, and the frozen wall-clock timeout. Timeout and PID-based process-tree termination reuse the existing exec helper and its tests; launch adds no independent supervisor. [R5] [R13] [dod arm 2] The test asserts the host artifacts outside `work/`. It asserts refusal of a linked run path, a linked checkout path, tools `/` and tools that hold the run. It asserts a non-zero exit, with the transcript written, for a failed, a timed-out and a missing worker. Both CI platforms run these cases. [R14] [R15] [dod arm 2]
  - 3. Tests score fixture runs. A complete run scores each criterion. A run with no receipt scores 0 on that criterion. A run with no evaluator result for a criterion reports it `unavailable`. A ship before the review breaks the order criterion. A transcript-only DoD command earns no point. A change outside the allowed paths loses the scope points. [R6] [dod arm 2] Fixtures also reject stale or wrong-candidate DoD and review receipts, distinguish missing worker receipts from missing evaluator evidence, and cover tracked, untracked, deleted and renamed out-of-scope paths. Protected-file changes and the separately observed violations are recorded without adding points. Journal fixtures use the event shapes that `card-ship.ts` writes at the pilot base, and a dry-run ship without `headSha` earns the order points. `probes: {}`, a partial probe map, `typecheck: {}` and a missing candidate give `unavailable`. A receipt with expected exit 1, or one that timed out, scores 0 on dod. A change list against another baseline gives scope `unavailable`, and preparation changes cost no scope point. A refused pre-review ship command is recorded with its reference. [R19] [R20] [R21] [R22] [R23] [dod arm 2]
  - 4. A test feeds a fixture transcript and `InstructionsLoaded` log to `exposure` and asserts each of the five states with its event reference. [R7] [dod arm 2] Generated text is separate. Negative and unknown observations cite the inspected logs and explain their coverage limits. A successful Read of `/work/wt/PILOT-TASK/CLAUDE.md` gives `CLAUDE.md` its state; a path under no recorded checkout stays `unknown`. A Read whose result covers fewer lines than the file gives `excerpt`; one with no coverage gives `unknown`. An agent invocation and hook output in the frozen shapes give their states and generated entries; a transcript with neither carries the coverage note. [R24] [R25] [R26] [dod arm 2]
  - 5. Fixture score tables cover fewer than three usable runs, an entirely absent condition, unresolved contamination despite sufficient usable rows, and unavailable required measurements; each gives INCONCLUSIVE. With complete uncontaminated measurements and three usable runs per condition, two failures of the same criterion in one condition give TARGETED_FOLLOWUP; otherwise the result is NO_TARGETED_SIGNAL. INCONCLUSIVE takes precedence over repeated failures. Valid outcomes exit 0; malformed input exits non-zero. Two rows with one `run` value exit non-zero. [R8] [R27] [dod arm 2]
  - 6. Recorded in `prereg.md` and reviewer-verified: on snapshots of both conditions, behind the boundary with a tools directory that holds Node 22.18 or later, the public verification command exits 0. `check:tree` runs as many tests in each snapshot as at the pilot base; without the listed exclusions the C snapshot fails. The record lists each excluded range with the C text it asserts on, and each setup edit with the assertions it keeps running. Every behavioural assertion of the six test files that f8b7339e dropped from `check:tree`, the `initProject` profile checks of `readme.test.ts` included, executes and passes in both snapshots. The checkout's `package-lock.json` equals the pilot base's. The hidden probes fail on the reverted snapshot for the behavioural reason and pass with the reference patch. The trace search is clean. [R1] [R2] [R3] [R16] [R18]
  - 7. Reviewer-verified against the diff (this R3 is the pilot's design review): `prereg.md` meets R1 and R2 and covers task relevance, condition differences, measurement validity, isolation and caps; STATE.md meets R9. [R1] [R2] [R9] The reviewer verifies the R11 feasibility assessment and that implementation stayed within its boundaries. [R11] The reviewer verifies that each excluded range asserts only on text that C removes or replaces, and that each setup edit restores no removed file or text. The isolation section names T1-TEXT-PILOT-BOUNDARY and T1-TEXT-PILOT-EGRESS. [R16] [R17] [R28]
  - 8. Importing pilot.ts executes no subcommand and writes no artifact; npm run typecheck covers the imported script. The diff names only allow_paths and satisfies R12; tests/surface/text-inventory.test.ts passes unchanged. [R10] [R12] [dod arm 1] [dod arm 2]
depends_on: [T1-TEXT-PILOT-BOUNDARY, T1-TEXT-PILOT-EGRESS]
budget: 1200
size_exception: "approved by the owner (asun28) on 2026-12-15 in session 462b5ede, option 'Isolation card first (Recommended)': stop this goal, draft a separate card for the worker's file boundary, and rerun this card later with budget about 1200 for the other R3 decision 1 findings. Estimate, not a measured draft, counted against main as added plus deleted lines outside this card file: pilot.ts about 360 (281 at b4ed7649), the test about 410 (275), prereg.md about 400 (312), STATE.md 16 (14), fixtures 14 (8); 890 at b4ed7649. That sum is 1200. A second estimate, the STOP record's 300 lines for F1 and F3 to F12 plus about 40 for launch behind the boundary, the /work paths, the node_modules copy and issue 1100, gives about 1230. A candidate over 1200 stops and asks the owner. The card changes no code path under src/."
tdd: true
sweep: "Main d2375fef. Prototype: branch T1-TEXT-PILOT-HARNESS, candidate f8b7339e (884 changed lines) and STOP record b4ed7649; R3 decision 1 verdict .review/T1-TEXT-PILOT-HARNESS.r3.1.e6a8b83b.json, 12 findings. Reuse: `boundaryCommand` and `wslPath` of eval/text-ablation/scripts/pilot-boundary.ts (T1-TEXT-PILOT-BOUNDARY, PR 1099; T1-TEXT-PILOT-EGRESS, PR 1101); runner and process-tree stop in src/probes/exec.ts; DryRunShipPath; receipt fixtures in tests/scenarios/dod-receipt-required.test.ts; `pathAllowed`; `discover` and `readTree` of inventory.ts. The OPERATION_INTENT and dry-run OPERATION_RESULT shapes are in src/loop/card-ship.ts at the pilot base. Node 22.18 supports `--test-skip-pattern`, but R16 excludes assertions, not tests. package.json and package-lock.json are unchanged from the pilot base dcf40990 to main. Issue 914 constraints 4, 6, 7 and 11 apply. Issue 1100 is folded in as R14."
forbid:
  - "host administration: no change to an OS account, an ACL, /etc/wsl.conf, .wslconfig or a distro, and no package install"
  - "a model call, a `claude` run or a paid API"
non_goals:
  - "running a model session: card T1-TEXT-PILOT-RUN"
  - A general experiment runner, semantic test-weakening detector, universal shell parser or new process supervisor; R11 defines the feasibility STOP.
  - "a grading model, blinded packages, condition B, the prune rule, product-text deletion"
  - "changing a card of issue 912 or 913, or the text under audit"
  - "changing pilot-boundary.ts, pilot-boundary.sh or pilot-egress.py; issue 1102 (the upstream-reset probe) belongs to T1-TEXT-PILOT-EGRESS"
  - "the owner's preconditions for T1-TEXT-PILOT-RUN: the tools directory with the pinned `claude` CLI, the confirmed `egress` host, and nothing placed under /usr outside /usr/local"
  - "proof that loop records and instructions.jsonl, which the worker can write inside /work, are unaltered, and the leak audit of calls to the API host: T1-TEXT-PILOT-RUN"
hygiene: "Owner request of 2026-12-12 ('draft the text-audit pilot card'); design agreed by Claude Opus 5.5 and Codex gpt-6-astra in round 3, card text in round 4 (all amendments applied). Scheduled behind MyInspection lanes (ruling P4). Revision 1 after R3 decision 1 (block, 12 findings, 2 P0) and the R11 feasibility STOP of 2026-12-15: owner choice 'Isolation card first (Recommended)' in session 462b5ede; T1-TEXT-PILOT-BOUNDARY and T1-TEXT-PILOT-EGRESS have merged. The plan asks for no changelog fragment."
---

# T1-TEXT-PILOT-HARNESS

## Deliverable
The text-audit pilot's frozen pre-registration, both condition snapshots, a fixed launch recipe behind the pilot boundary, and the scoring, exposure and decision functions, all tested without a model call.

## Context
The owner paused exhaustive classification (issue 912) and phase 2 (issue 913) on 2026-12-12 (ruling P3). One bounded pilot runs first. Plan section Pilot fixes its design. This card prepares the pilot; T1-TEXT-PILOT-RUN spends the money.
R3 decision 1 blocked candidate f8b7339e with 12 findings. The lane stopped under R11, because the worker had no filesystem boundary. T1-TEXT-PILOT-BOUNDARY and T1-TEXT-PILOT-EGRESS now supply the boundary. This revision continues on the stopped branch.

## Pre-registration items
R1 refers to this list. Each item is a named section of prereg.md.
- The pilot base SHA, the candidate table, the chosen task and its hidden probes with weights.
- The worker prompt with the sanitized task definition.
- The exact path lists of A and C, and the common preparation with the excluded assertion ranges and setup edits.
- The score criteria and the outcome rules.
- The seed and run order, the caps, the wall-clock and turn limits, and the continuation and retry rules.
- The boundary parameters: distro, tools path, `egress` value, fixed values and passed names.
- The launch recipe, the exposure method, and the substitutions for issue 914.
- The selected inventory excerpts revalidated against the pilot base.
- The pilot-base reconciliation of files.csv, stored in prereg.md.
- The input and output schemas of score, exposure and decide.

## Design
- Run layout: `<run>/work` is bound at `/work`. It holds `repo` (the snapshot), `wt`, `state`, `home`, `claude` and `instructions.jsonl`. `transcript.jsonl`, `launch.json` and `evaluator.json` stay in `<run>`.
- Fixed values: `HOME=/work/home`, `CLAUDE_CONFIG_DIR=/work/claude`, `AIDLC_STATE_DIR=/work/state`, `PILOT_RUN_DIR=/work`, `PATH=/tools/bin:/usr/bin:/bin`, the git configuration variables, `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1` and `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`. The Windows names go.
- Passed name: `ANTHROPIC_API_KEY` only. The boundary sets `HTTPS_PROXY`; prereg.md sets no `HTTP_PROXY`, `NO_PROXY` or `ANTHROPIC_BASE_URL`.
- Launch recipe: `/tools/bin/claude` with the frozen flags. prereg.md names the distro, the tools path and the `egress` `host:port` of the API host; the owner confirms the last two before T1-TEXT-PILOT-RUN.
- prereg.md replaces "Disabled WebSearch and WebFetch do not stop shell network access" with the egress boundary: the worker reaches only the `egress` value.
- Exclusions: each prereg.md line is `<file>:<first>-<last>`, the C text it reads, and the replacement text where a module-level read moves. `snapshot` applies them at the pilot base, before the commit, in A and C alike.
- A test that reaches a removed file through product code, such as a `readme.test.ts` test that calls `initProject` (it reads `templates/REVIEW.md` and `templates/CLAUDE.aidlc.md`), keeps its behavioural assertions under R28. One fitting edit, in the test file of the snapshot only: the test's setup answers the template reads of `initProject` with fixed placeholder text through a `node:test` mock of `fs.readFileSync` and `syncBuiltinESMExports`, so no removed file returns and no `src/` file changes. Assertions on the template text itself are excluded under R17.

## R3 decision 1 findings
| Finding | Severity | Covered by |
|---|---|---|
| F1 whole-file-test-exclusion | P0 | R16, R17; acceptance 1, 6, 7 |
| F2 worker-filesystem-not-isolated | P0 | T1-TEXT-PILOT-BOUNDARY and T1-TEXT-PILOT-EGRESS; R4, R5, R13, R14; acceptance 2 |
| F3 dry-run-ship-evidence-mismatch | P1 | R19; acceptance 3 |
| F4 missing-evidence-counted-as-result | P1 | R20; acceptance 3 |
| F5 receipt-controls-expected-success | P1 | R21; acceptance 3 |
| F6 scope-baseline-includes-preparation | P1 | R22; acceptance 3 |
| F7 exposure-ignores-task-worktree | P1 | R24; acceptance 4 |
| F8 read-request-assumed-complete | P1 | R25; acceptance 4 |
| F9 exposure-source-coverage-gap | P2 | R26; acceptance 4 |
| F10 duplicate-attempts-count-as-runs | P1 | R27; acceptance 5 |
| F11 launch-failure-exits-success | P1 | R15; acceptance 2 |
| F12 refused-ship-attempts-unobserved | P2 | R23; acceptance 3 |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-pilot.test.ts tests/surface/text-inventory.test.ts
```
- Expected exit code: 0
- Assertion: automated acceptance checks pass; item 6 is recorded in prereg.md; reviewer checks in items 7 and 8 are satisfied. A feasibility STOP does not satisfy this DoD.

## PR summary

### What
This change adds the text-audit pilot's frozen pre-registration and its harness script. `pilot.ts` builds the condition snapshots, launches one session behind the pilot boundary, scores a run, lists exposure and decides the outcome. No model runs in this card.

### Why / Intent
Owner ruling P3 of 2026-12-12 runs one bounded pilot before more text classification. Card T1-TEXT-PILOT-RUN spends the money; this card fixes the protocol first. Revision 1 repairs the 12 findings of R3 decision 1 and uses the boundary of T1-TEXT-PILOT-BOUNDARY and T1-TEXT-PILOT-EGRESS.

### How / Behaviour
Read `eval/text-ablation/pilot/prereg.md`, then `eval/text-ablation/scripts/pilot.ts`, then `tests/surface/text-pilot.test.ts`. `snapshot` exports the pilot base, reverses the task patch, applies listed line edits to tests and the C list, and copies `node_modules`. `launch` hands the `boundaryCommand` result to `run` of `src/probes/exec.ts`. `score`, `exposure` and `decide` read fixed record kinds and print JSON or the outcome.

### System impact
The repository gains one script, its fixtures and its test under `eval/` and `tests/surface/`. The typecheck covers the script through the test import. No loop behaviour changes.
CLI/API/state compatibility: Not applicable: no command, option, configuration key or record of aidlc changes.
Performance and resource lifetime: A real snapshot reads about 2270 files and copies `node_modules` (48 MB). `launch` starts one `wsl.exe` process, and the shared runner ends its tree at the wall clock. The test runs in about 20 seconds.
Concurrency and locking: No lock is taken. Two snapshots into separate directories can run at once; a non-empty `--out` is refused.

### Security
Permissions and trust boundaries: The worker sees only `/work` (the run's `work/`) and `/tools`, and reaches one host through the proxy. `launch` refuses a linked run or checkout path and a tools path that holds either (issue 1100).
Untrusted input: Run records are parsed as JSON and checked field by field; missing or malformed evidence is `unavailable`. A malformed or repeated CSV row exits 1. A last log line that a worker timeout cut is listed as incomplete, not parsed. Shell programs in a transcript are not parsed.
Secrets and personal data: The model key passes by name only. `launch.json` keeps the receipt without stdout and without environment values. The tests assert names and fixed test values only.
Dependency changes: None.

### Tests and review
Eleven tests cover acceptance 1 to 5 and 8 with fixture repositories, a scripted runner and fixture run records in the shapes `card-ship.ts` writes. Acceptance 6 ran on real snapshots behind the boundary and is recorded in `prereg.md`. Acceptance 7 is the R3 design review.
Failure cases: Linked paths, wrong tools paths, a failed, timed-out or missing worker, stale or wrong-candidate receipts, malformed evidence, another baseline, premature and uncertain-time ships, ambiguous goals, repeated CSV runs and a cut last log line each have a test.
Evidence and verification limits: The DoD output is in the Attempt evidence. No model session ran, so the CLI flags and the frozen record shapes are not verified; the RUN card's dry runs check them.

### Risk
Low: the change adds files under `eval/` and one test and changes no product code.
Failure and detection: A wrong snapshot shows in the trace search, the one-commit check or the public verification command. A failed launch exits 1 after it writes the transcript.
Rollback and state recovery: Revert the merge commit. The pilot leaves no state in the repository.

### Ownership
Card T1-TEXT-PILOT-HARNESS, plan `plans/agent-text-audit.md` section Pilot, owner ruling P3 of 2026-12-12, issue 1100.

### Docs
`eval/text-ablation/STATE.md` gains section Pilot. The plan asks for no changelog fragment.

## Attempt evidence
Revision 1 rerun (goal `g-20261218045537-b02a83`, owner ruling 2026-12-18): the candidate of goal `g-20261215061807-83c8a7`, stopped for time, continues unchanged. Merge `f50a2da1` brought main `0297ff8a` (allow_paths `probes/` and `fixtures/` as directories) into the branch. The DoD passed again: typecheck exit 0, 35 of 35 tests. Changed lines outside this card file: 1132 of the 1200 budget.
R3 decision 1 of this goal (block, 5 findings, verdict `.review/T1-TEXT-PILOT-HARNESS.r3.1.a4d3b9e5.json`) and the repair. RED: commit `7afd5a83`, 2 of 5 tests of acceptance 3 and 4 fail (receipt `_local/lanes/T1-TEXT-PILOT-HARNESS/run3/red-r3-1.txt`). Changed lines after the repair: 1152 of 1200.
- P1 cross-journal order: a ship event in the review's journal is ordered by `seq`; an event of another journal is ordered by `ts`, and one without a usable time is in `uncertainShip` (acceptance 3).
- P1 failed agent: a Task is `whole` only with a non-error result and a snapshot line count of its agent file; otherwise `unknown` with the reason (acceptance 4).
- P2 changed file: a Read of a file in the evaluator change list, or named by a non-Read tool call, is `unknown` (acceptance 4). R3 decision 2 replaced this rule; see below.
- P2 Grep count: `path:count` keeps the path as `listed`; the assertion that expected `not observed` now expects `listed` (acceptance 4).
- P2 shell text: Bash output always marks the paths it names `unknown`. Only a plain `aidlc` or `node .../bin/aidlc.js` command with no shell operator is generated text (acceptance 4).
Guard sweep of this repair: 18 one-at-a-time mutants of `pilot.ts`, 17 killed.
- acceptance 3: `journal-seq-everywhere`, `journal-time-everywhere`, `ship-uncertain-dropped`
- acceptance 4: `task-no-result`, `task-error`, `task-count`, `edited-evaluator`, `edited-calls`, `edited-filter`, `edited-check`, `grep-count`, `grep-excerpt-mode`, `bash-named-always`, `aidlc-anchor`, `aidlc-node`, `aidlc-metachar`, `aidlc-end`
- equivalent: `grep-count-digits` (`:\d+$` loosened to `:.*$`). Grep count mode prints `path:count` lines and a summary line without a colon, so the greedy path capture is the same.
R3 decision 2 (block, 1 finding, verdict `.review/T1-TEXT-PILOT-HARNESS.r3.2.f3533aae.json`): a shell edit, a limited Read and a restore still gave `whole`. RED: commit `0b46bd58`, acceptance 4 fails (receipt `_local/lanes/T1-TEXT-PILOT-HARNESS/run3/red-r3-2.txt`). The repair, with no shell parser:
- A Read from line 1 that returns fewer lines than its `limit` (2000 without one) is `whole`: the file ended at the Read. A Read that starts after line 1 is `excerpt`.
- Otherwise the snapshot count decides only when no call other than Read, Glob, Grep or Skill was issued before the Read's result; else the Read is `unknown`. The evaluator change list is no longer read.
- prereg.md, Exposure method, now states these rules and the Task, Grep count and generated-text rules of decision 1.
Changed lines after this repair: 1157 of 1200. Guard sweep: 13 mutants, 12 killed, all by acceptance 4: `writers-none`, `writers-any-time`, `writers-never`, `writers-at-or-before`, `writers-use-line`, `ended-first`, `ended-le`, `ended-default`, `why-first`, `why-ended`, `state-ended`, `state-first`.
- equivalent: `limit-number` (drop `Number()` around the limit). JavaScript `<` with a number operand converts the other operand the same way.
R3 decision 3 (block, 1 finding, verdict `.review/T1-TEXT-PILOT-HARNESS.r3.3.544124b2.json`): a truncated first page with a PARTIAL view notice gave `whole`. RED: commit `94cc67b8`, acceptance 4 fails (receipt `_local/lanes/T1-TEXT-PILOT-HARNESS/run3/red-r3-3.txt`). Changed lines after this repair: 1159 of 1200. The repair: the end-of-file rule applies only when every non-blank line of the result is a numbered line; otherwise the snapshot count rule decides, as for a Read that reached its limit. prereg.md, Exposure method, says so. Guard sweep: 3 mutants, all killed by acceptance 4: `plain-dropped`, `plain-any-line`, `plain-unanchored`.
R3 decision 4 (block, F7, verdict `.review/T1-TEXT-PILOT-HARNESS.r3.4.a58f9280.json`): a worker timeout that cuts the last transcript line made `score` and `exposure` throw. Owner ruling of 2026-12-18: repair F7 and take decision 5. RED: commit `cf5f0b41`, acceptance 3 and 4 fail with `SyntaxError: Unterminated string in JSON`. The repair:
- `readLog` parses each line of `transcript.jsonl` and `work/instructions.jsonl` once. A last line without a newline that does not parse is dropped and named in `incomplete`. A bad line before it still throws, because a timeout cuts only the end.
- `score` computes every criterion from the complete lines and returns `incomplete`. `exposure` returns `incomplete`, adds it to the coverage note, and gives unobserved paths `unknown`, not `not observed`.
- Input forms the hunks handle, each with its test: log missing (acceptance 4 `none`); empty last part after a final newline (every fixture); whole last record without a newline (acceptance 3, new line); cut last record in the transcript (acceptance 3 and 4) and in the instructions log (acceptance 4).
Guard sweep: 6 mutants, all killed: `empty-tail-parsed` (acceptance 4), `cut-throws` (3 and 4), `unseen-not-observed` (4), `cut-not-in-note` (4), `cut-not-reported` (3 and 4), `whole-tail-dropped` (3). Changed lines after this repair: 1177 of 1200.
Revision 1 run (goal `g-20261215061807-83c8a7`). The run of revision 0 is in the cancelled goal `g-20261215001801-0f00a5`: RED `ec4cf5ff`, candidate `f8b7339e`, R3 decision 1 block with 12 findings, R11 STOP `b4ed7649`.
Base sync: merge `5463962b` brought main `34684061` (boundary, egress, card revision 1) into the branch. No rebase.
RED: commit `b734cb2c`, the revision 1 tests against the merged `pilot.ts` and `prereg.md`: 9 of 11 tests failed on the missing behaviour (no `node_modules` copy, other runner calls, no refusal, no rejection, scores, `manifest.filter`, no repeat check); the refusal and import tests passed.

| Item | Proof | Result |
|---|---|---|
| 1 | `text-pilot.test.ts` acceptance 1 (two tests): fixture snapshots, C list, `/work/wt`, kept test files and `check:tree`, a removed range and a setup edit, malformed edits, dereferenced `node_modules` outside the commit, emptied directories removed, inside and non-empty `--out`, planted trace | pass |
| 2 | `text-pilot.test.ts` acceptance 2 (three tests): the runner gets exactly the `boundaryCommand` result for the prereg.md parameters, caps and wall clock; host artifacts beside `work/`; linked run, `work/` and checkout refused; tools `/`, holding the checkout (any case, after normalization) or the run refused; failed, timed-out and missing worker. Run on Windows and on Linux (WSL Ubuntu, Node 22.23.1) | pass |
| 3 | `text-pilot.test.ts` acceptance 3 (four tests): complete run 20; the goal of the final candidate, two such goals unavailable; no receipt, transcript-only DoD; malformed probes, typecheck, changes and candidate unavailable; exit, expected exit and timeout; digest-bound order with `card-ship.ts` shapes and no `headSha`; other baseline; out-of-scope paths; premature intents, issued operations and ship-pattern calls with results; a cut last transcript line scores in full and is listed in `incomplete` | pass |
| 4 | `text-pilot.test.ts` acceptance 4: five states with refs; `/work/wt/PILOT-TASK/CLAUDE.md`; unattributed and relative paths `unknown`; Read coverage whole, excerpt and unknown; Task and hook records; coverage notes with and without them; cut last lines of the transcript and the instructions log in `incomplete`, the note and `unknown` | pass |
| 5 | `text-pilot.test.ts` acceptance 5: outcome precedence, CLI exit codes, a repeated `run` | pass |
| 6 | `prereg.md`, Acceptance 6 record: snapshots A and C behind the boundary, verification exit 0, `check:tree` 470 of 470 in each, 81 of 81 in the six files, C fails 19 without the lines, lock file equal, probes fail reverted and pass with the reference | recorded; reviewer-verified |
| 7 | `prereg.md` (R11 record, excluded ranges and setup edits, isolation names both cards) and `STATE.md` section Pilot | reviewer-verified |
| 8 | `text-pilot.test.ts` acceptance 8 and the DoD typecheck; `text-inventory.test.ts` unchanged and green; diff only in allow_paths | pass |

R28: the setup edit works. A `node:test` mock of `fs.readFileSync` with `syncBuiltinESMExports` answers `initProject`'s reads of the two removed templates in the test process, and the same module loads in the CLI child through `--import`. All `initProject` checks of `readme.test.ts` and `mirror.test.ts` run and pass in C. The mock answers only when the template is missing, so A runs unchanged.
Two lines of the edit list are not assertion ranges or setup reads: `prose.test.ts:136` and `claude-md-dupes.test.ts:13-14` remove locals only excluded lines read. `tsc` with `noUnusedLocals` refuses them otherwise.
R3 decision 1 (block, 9 findings) and the repair, each with a test that fails on candidate `5e4182f3` (receipt `_local/lanes/T1-TEXT-PILOT-HARNESS/run2/red-r3-1.txt`, 6 of 12 tests fail):
- P0 settings comparison: `mirror.test.ts:66-69` is now a setup edit. It compares every setting but the hooks, and each hook event but Stop and UserPromptSubmit, against the template. The edited file passes 11 of 11 in the A and C snapshots on the host, with a clean typecheck. The import edit `mirror.test.ts:6` is gone.
- P1 baseline: scope needs a 40-hex `baseline` in `evaluator.json` equal to that of `launch.json`.
- P1 candidate: `candidate` must be a string before the SHA match.
- P1 change shapes: status `A`, `M`, `D` or `U` with a `from`, or a non-string status, is malformed and `unavailable`.
- P1 goal: dod and order read the goal whose card run holds the final candidate, and that goal's journal only. Two such goals: `unavailable`.
- P2 line counts: `exposureManifest` counts each file in the run's snapshot commit; a file that commit lacks has no count, and its Read is `unknown`.
- P2 Grep: in `content` mode, `path:text` without a line number is an excerpt; other modes list paths.
- P2 ship chronology: a ship-pattern call before the pass review's `ts` is premature; a call without a usable time is in a separate `uncertainShip` list; a call after the review is in neither.
- P2 unknown evidence: each `unknown` path cites its event, its reason, and the inspected logs with line counts.
Input forms the repair hunks handle, with the test that covers each (A1 to A4: the acceptance tests of that item):
- `candidate`: a 40-hex string, absent, a short or upper-case or longer string, an array holding the SHA (A3 complete run).
- `baseline`: equal 40-hex, another SHA, absent in one record, absent in both, a non-SHA string in both (A3 stale receipts).
- change entries: status A, M, D, U or R with the right fields; unknown status; no path; R without `from`; M with a numeric `from`; an array status (A3 complete run).
- card runs: none of the final candidate, one in a later goal, the review in another goal's journal, two goals of the final candidate (A3 goal test).
- ship-pattern calls: before, after, with a non-ISO or numeric or missing timestamp, with a review without `ts`, with no pass review (A3 premature ship).
- Grep results: `content` mode with and without line numbers, the default mode, `count` mode (A4).
- Read of a path with no count in the snapshot; snapshot counts for A and C, and no baseline (A1 and A4).
- `unknown` notes: shell, no recorded checkout, Read without numbers, no line count (A4).
- the settings setup edit: the edited `mirror.test.ts` passes in the A and C snapshots (host run, above).
Linux finding during BUILD: `cpSync` with `dereference: true` kept a nested link as a link on Linux, so `snapshot` copies `node_modules` with its own link-following walk.
Guard sweep: 124 one-at-a-time mutants of `pilot.ts` (and the ship pattern of `prereg.md`), each in its own scratch clone, run on the final `pilot.ts` and the final test file. Killed: 122. Each line names the acceptance item of the first failing test.
- acceptance 1: `c-claude-md`, `c-hooks`, `c-remove`, `clean-dirs`, `config-merge`, `edits-anchor`, `edits-first-0`, `edits-last-lt-first`, `edits-no-match`, `edits-not-applied`, `edits-past-end`, `edits-replacement-ignored`, `edits-sort`, `manifest-base`, `manifest-sha`, `node-modules-in-commit`, `node-modules-links`, `node-modules-no-copy`, `out-inside`, `out-not-empty`, `trace-search`
- acceptance 2: `baseline-missing`, `dry-budget`, `dry-clock`, `env-fixed-dropped`, `fail-before-write`, `linked-flag`, `linked-root-skipped`, `linked-run-skipped`, `linked-self-only`, `linked-work-as-run`, `mkdir-before-refusal`, `no-catch`, `no-fail-throw`, `pass-all`, `tools-case-path`, `tools-case-tools`, `tools-holds-reversed`, `tools-no-normalize`, `tools-root-skipped`, `tools-run-skipped`, `work-not-run`
- acceptance 3: `ambiguous-known`, `baseline-ignored`, `baseline-sha`, `bound-any`, `call-timestamp`, `cand-anchor-end`, `cand-anchor-start`, `cand-case`, `cand-string`, `changes-array`, `changes-from-absent`, `changes-path`, `changes-rename-from`, `changes-status`, `changes-status-coerce`, `dod-clean`, `dod-command`, `dod-commit`, `dod-exit`, `dod-expected`, `dod-expected-relative`, `dod-first-success`, `dod-ran`, `dod-timeout`, `dod-timeout-loose`, `goal-events-all`, `intent-digest`, `intent-kind`, `known-dod`, `known-order`, `order-seq`, `premature-issued`, `premature-kind`, `premature-result`, `premature-seq`, `premature-tools`, `probes-partial`, `probes-type`, `protected`, `result-op`, `result-status`, `review-digest`, `review-outcome`, `scope-allowed`, `scope-from-ignored`, `ship-pattern-all`, `ship-pattern-space`, `time-type`, `typecheck-fraction`, `typecheck-int`, `uncertain-dropped`, `when-call-ts`, `when-compare`, `when-no-review`, `when-review-ts`
- acceptance 4: `exp-aidlc-generated`, `exp-error-skip`, `exp-grep-colon`, `exp-grep-excerpt`, `exp-grep-mode`, `exp-hook`, `exp-instructions`, `exp-note-agent`, `exp-note-hook`, `exp-rank`, `exp-read-arrow`, `exp-read-max`, `exp-read-min`, `exp-read-nocount`, `exp-read-nocoverage`, `exp-repo-root`, `exp-skill`, `exp-task`, `exp-unattributed-dropped`, `exp-unknown-refs`, `exp-unknown-why`, `exp-worktree-root`
- acceptance 5: `decide-repeat`, `decide-repeat-self`
- acceptance 8: `entry-guard`
- equivalent: `exp-abs` (drop the `isAbsolute` test before the checkout match). A relative path resolves against the scoring host's working directory, which is never under `/work`, so it still falls to `unknown`.
- equivalent: `bound-first` (take the first goal of the final candidate instead of the only one). With two such goals, dod and order are `unavailable` before the record is read, so no input tells them apart.
