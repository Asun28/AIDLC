---
id: T0-SHIP-CI-NARRATIVE
title: "A GitHub ship's CI failure is classified from its gate line, failed-job lines and step lines only, so a card ID, account or base that holds RUFF keeps pending checks a CI wait (issue 1116)"
status: todo
branch: T0-SHIP-CI-NARRATIVE
worktree: D:\wt\AIDLC\T0-SHIP-CI-NARRATIVE
allow_paths:
  - src/delivery/ship.ts
  - src/delivery/github-ship.ts
  - src/loop/card-ship-result.ts
  - tests/scenarios/ci-narrative.test.ts
  - changelog.d/T0-SHIP-CI-NARRATIVE.md
  - specs/tasks/T0-SHIP-CI-NARRATIVE.md
dod_command: npm run typecheck && node --test tests/scenarios/ci-narrative.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `GitHubShipPath` ends a ship or a CI resume with `[CI-GATE-RED]` or `[CI-GATE-TIMEOUT]`, its result shall carry `ciEvidence`, which holds that gate line, the failed-job lines and the `[CI-GATE-STEP]` lines in output order, and no other line.
  - R2. When a `ci-red` or `ci-timeout` result carries `ciEvidence`, `applyShipResult` shall classify the CI failure and read the CI run id from `ciEvidence` alone.
  - R3. When a `ci-red` or `ci-timeout` result carries no `ciEvidence`, `applyShipResult` shall classify the receipt's stdout and stderr and read the run id from them, as before.
  - R4. `changelog.d/T0-SHIP-CI-NARRATIVE.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/ci-narrative.test.ts`, new, acceptance 1. CardRunner ships through `GitHubShipPath` with scripted git and gh. One check stays `in_progress` past `ciTimeoutMs` 0. Five rows vary the card ID (T1-LINT, T1-RUFF-LINT), the account (alice, ruff-bot) and the base (main, ruff, runs/7). In each row `card next` gives `wait`, class `unknown`, state WAIT and `ciWait.pr` 42, and keeps the candidate, the DoD receipt and the attempt count. With the check green, the next `card next` gives `close`, with one `git push` in all. RED on 34684061: the three RUFF rows get `build`, class `code-defect` and state BUILD. [R1] [R2] [dod arm 2]
  - 2. Same file, acceptance 2, the same five rows. Actions job 456 of run 123 failed at `Set up job`. `card next` gives `ship`, class `transient` and one rerun with run id `123`. RED on 34684061: the three RUFF rows get `build` and class `code-defect`, and the `runs/7` row records run id `7`. [R1] [R2] [dod arm 2]
  - 3. Same file, acceptance 3. Job 456 failed at `Run ruff check .`, and its log holds a ruff diagnostic. `card next` gives `build`, class `code-defect` and no DoD receipt. It passes on 34684061. It fails when the failed-job lines are left out of `ciEvidence`. [R1] [R2] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and the named tests fail. M1 failed-job lines left out of `ciEvidence`: every row of acceptance 2, as the run id is lost, and acceptance 3. M2 step lines left out: every row of acceptance 2. M3 gate line left out: every row of acceptance 2. M4 the `[SAGA-RESUME]` line kept in `ciEvidence`: the T1-RUFF-LINT rows of acceptance 1 and 2. M5 `ciEvidence` set for `[CI-GATE-TIMEOUT]` only: the rows of acceptance 2 other than the first. M6 `applyShipResult` reads the receipt in place of `ciEvidence`: the RED of items 1 and 2. [R1] [R2]
  - 5. Existing tests. No existing line of a test file changes. Every test of `tests/scenarios/ci-wait-resume.test.ts` passes; its scripted results carry no `ciEvidence`, and its rows of class `unknown` and `transient` keep their outcomes. [R3] [dod arm 2]
  - 6. The changelog fragment meets R4, and `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 119
tdd: true
diagnosis:
  root_cause: "The `fail` helper of `GitHubShipPath` (src/delivery/github-ship.ts:454) ends every failure with `[SAGA-RESUME] aidlc card next <id>`. The output before it holds the account line (:490), the base sync line (:837) and the PR lines (:613, :617). `applyShipResult` classifies that whole receipt (src/loop/card-ship-result.ts:382-384). `readGate` passes every line that is not a gate line to the log patterns (src/core/ci-policy.ts:118). The pattern `ruff` (src/core/ci-policy.ts:30) then matches a card ID, account or base, and the class is `code-defect`. A `ci-timeout` of that class refutes the success and goes to BUILD (src/loop/card-ship-result.ts:413), not to the CI WAIT (:397)."
  same_class: "Every reader of the ship receipt text in `applyShipResult`. The run id (src/loop/card-ship-result.ts:386) reads the same text; R2 fixes it, since a base `runs/7` gave run id 7. The merge-conflict reader (src/loop/card-ship-result.ts:27) already skips the resume command. `classifyVerdict` reads quota words from the same receipt for a review outcome (src/core/review-policy.ts:93); this card does not check whether an account or base can match there (non_goals). The scaffold path sets no `ciEvidence`, so its receipt is read whole (R3). `aidlc ci classify --log` (src/cli/main.ts:1556) reads a file an operator gives."
sweep: "Base: main 34684061. Lines read with `grep -n` on that commit. The prototype ran tests/infra/github-ship.test.ts, tests/infra/github-ship-draft-ready.test.ts, tests/infra/github-ship-resume-draft-ready.test.ts, tests/infra/ship.test.ts, tests/scenarios/ci-wait-resume.test.ts, tests/scenarios/ci-rerun.test.ts, tests/core/ci-policy.test.ts and tests/surface/card-runner-family.test.ts: 489 pass, 0 fail. `card-ship-result.ts` stays under the byte and line caps of rule A9. `aidlc cards impact` lists one open card on these paths: T1-R3-PANEL (todo) holds src/loop/card-ship-result.ts, so the two run in separate lanes."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/"
non_goals:
  - "the scaffold ship path: its output format belongs to `scripts/task.ps1` of the downstream repository, and its receipt is classified whole as before (R3)"
  - "the quota read of `classifyVerdict` on a failed ship receipt: a follow-up issue if an account or base can match a quota word there"
  - "the log patterns of `src/core/ci-policy.ts` and `aidlc ci classify --log`"
hygiene: "Issue 1116. Prototype on 34684061: 95 changed lines outside the card file (src 14, the test file 80, the fragment 1). Budget 119 is 125% of 95, rounded up. RED, Windows, Node 22.23.1: `node --test tests/scenarios/ci-narrative.test.ts` exits 1, 7 of 11 tests fail. Acceptance 1, T1-RUFF-LINT: deepStrictEqual gets ['build', ['code-defect'], 'BUILD', undefined], expected ['wait', ['unknown'], 'WAIT', 42]; the narration reads `CI code defect (\"code: RUFF\")`. Acceptance 2, base runs/7: run ids ['7'], expected ['123']. Each mutant of item 4 failed its named tests in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (card-ship-result.ts is a card-runner file: run the tests `cards impact` lists for it, tests/surface/card-runner-family.test.ts included, before R3); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T1-TEXT-PILOT-EGRESS (the tests check what the runner does with the evidence, not only that the field exists); T0-BASE-SYNC-CLEAN-MERGE (the new tests spawn no git process)."
doc_sync: "docs/OPERATIONS.md, Ship gates (GitHub ship path): after the paragraph on independent jobs, state that the card runner classifies a GitHub CI failure, and reads its run id, from the gate line, failed-job lines and step lines, and the scaffold receipt whole. docs/ARCHITECTURE.md, the card runner outcome map (ci-red/ci-timeout -> classify): the same sentence. changelog.d/T0-SHIP-CI-NARRATIVE.md."
---

# T0-SHIP-CI-NARRATIVE

Issue: 1116

## Deliverable
On the GitHub ship path, pending checks at the CI timeout stay a CI wait whatever the card ID, account or base. A red check is classified from its own gate, job and step lines. A ruff diagnostic in a failed job still sends the card to BUILD.

## Context
The GitHub ship path prints its own lines beside the CI gate lines: the account, the base sync, the PR and the resume command with the card ID. The card runner classifies all of them. The log pattern `ruff` matches a card ID such as T1-RUFF-LINT. A pending timeout then becomes a code defect: the DoD receipt is cleared and a new BUILD attempt starts, with no failed job. The same holds for a red job that failed at `Set up job`, which would earn a rerun, and for an account or base that holds `ruff`. The fix keeps option A's rule from the issue, a narrative receipt kept apart from classification, in its smallest form. The native path passes its CI lines beside the receipt as text, and the classifier keeps its gate-line parser.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ci-narrative.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on main 34684061 items 1 and 2 fail as each states. Item 5 holds every existing test of the DoD files.

## PR summary

### What
On the GitHub ship path, pending checks at the CI timeout stay a CI wait for any card ID, account or base. A red check is classified, and its run id read, from its own CI lines.

### Why / Intent
Issue 1116. The runner classified the whole ship output, so `ruff` in a card ID, account or base made a code defect. A base `runs/7` gave run id 7. The option not taken is a structured receipt type: text beside the receipt is smaller.

### How / Behaviour
The `fail` helper of `GitHubShipPath` sets `ciEvidence` for `[CI-GATE-RED]` and `[CI-GATE-TIMEOUT]`. It holds the gate line, the failed-job lines and the `[CI-GATE-STEP]` lines, in output order. `applyShipResult` reads `ciEvidence` when it is set, else the receipt as before.
Read in order: `src/delivery/ship.ts`, `src/delivery/github-ship.ts`, `src/loop/card-ship-result.ts`.

### System impact
A ship result gains one optional field. The scaffold path sets none, so its receipt is read whole as before.
CLI/API/state compatibility: No command, option, exit code, configuration key or stored record changes. The field is not persisted.
Performance and resource lifetime: One string join per CI failure. No process, file or lock is added.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
Permissions and trust boundaries: Not applicable: no new path, permission or command.
Untrusted input: The CI lines are the same encoded gate lines the receipt held. Fewer untrusted lines now reach the classifier.
Secrets and personal data: Not applicable: no new output reaches logs, records or the pull request.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/ci-narrative.test.ts` ships through `GitHubShipPath` with scripted git and gh in five rows of card ID, account and base. Pending checks give a CI wait, then a close. A `Set up job` failure gives one rerun of run 123. A ruff diagnostic gives BUILD.
Failure cases: Six mutants of the guards each fail the tests the card names.
Evidence and verification limits: The DoD ran on Windows, Node 22. CI runs the full suite and the build.

### Risk
Low: three source lines change, and a result without the field takes the old path.
Failure and detection: A missed CI line would make a red check `unknown`, which stops STOP/ci and names the evidence.
Rollback and state recovery: Revert the commit. No state is left behind.

### Ownership
Card T0-SHIP-CI-NARRATIVE, goal g-20261218041559-88cf55, issue 1116.

### Docs
`changelog.d/T0-SHIP-CI-NARRATIVE.md`. `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` follow at the card's doc_sync.

## Attempt evidence

Attempt 1, base 0190a1ef, Windows, Node 22.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/ci-narrative.test.ts`, acceptance 1, five rows | pass; RED at 9d25fa6d (base code): the three RUFF rows got `build`, `code-defect`, BUILD |
| 2 | same file, acceptance 2, five rows | pass; RED at 9d25fa6d: the three RUFF rows got `build`, `code-defect`; the `runs/7` row got run id `7` |
| 3 | same file, acceptance 3 | pass, also on the base; fails under M1 |
| 4 | mutants M1 to M6, each alone in a copy with a node_modules junction | M1: acceptance 2 all rows and 3; M2: acceptance 2 all rows; M3: acceptance 2 all rows; M4: T1-RUFF-LINT rows of 1 and 2; M5: acceptance 2 rows 2 to 5; M6: the RED rows of 1 and 2. Each as the card names |
| 5 | `tests/scenarios/ci-wait-resume.test.ts` in the DoD; no existing test line changed | pass |
| 6 | `changelog.d/T0-SHIP-CI-NARRATIVE.md`; `tests/surface/changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck` (with `check:tree`) | exit 0 |

Guard sweep: each guard the change adds is covered by a mutant above. The sentinel test (M5), each part of `ciEvidence` (M1, M2, M3, M4) and the `ciEvidence` read (M6).
Sweep tests (card `sweep` list plus `tests/surface/card-runner-family.test.ts`): 493 pass, 0 fail.
