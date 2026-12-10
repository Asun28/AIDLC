---
id: T0-BUG-PROPERTY-ROWS
title: "Ten rows of the bug property index list each cause that their card's root_cause states, and each covered cause cites a test that fails when that defect is put back (issue 992)"
status: merged
branch: T0-BUG-PROPERTY-ROWS
worktree: D:\wt\AIDLC\T0-BUG-PROPERTY-ROWS
allow_paths:
  - docs/reliability/bug-properties.json
  - specs/tasks/T0-BUG-PROPERTY-ROWS.md
dod_command: npm run typecheck && node --test tests/surface/bug-properties.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In `docs/reliability/bug-properties.json`, the row of each card of table Rows shall hold the causes of that table, in its order, with the class and coverage it gives.
  - R2. Each `example` cause of table Rows shall cite the test that the table names, in the file it names.
  - R3. Each `none` cause of table Rows shall give a reason that names the check that no test makes.
  - R4. Every line of `docs/reliability/bug-properties.json` outside the ten rows of table Rows shall stay as on main.
acceptance:
  - 1. The DoD passes. `tests/surface/bug-properties.test.ts` acceptance 1 parses the file and finds each cited file and test name; the typecheck runs `npm run check:tree`. [R1] [R2] [dod arm 1] [dod arm 2]
  - 2. Reviewer-verified against the diff. The diff changes the ten lines of the ten rows of table Rows and no other line. Each changed row has the causes of table Rows in its order, and each kept cause is byte-identical to main. [R1] [R2] [R3] [R4]
  - 3. Revert check, attempt evidence. For each mutant of table Mutants, in a scratch worktree at the candidate, the mutant's command exits 0 without the mutant and exits 1 with it, and the failing test is the cited one. [R2]
  - 4. Reviewer-verified against the code at the base. Each mutant of table Mutants puts back the defect that its cause states, at one site that the card's `root_cause` names. [R2]
  - 5. Reviewer-verified. For each `none` cause, the search of section None finds no test that makes the check that the reason names. [R3]
  - 6. Reviewer-verified against the `root_cause` of each of the ten cards. Table Rows maps each cause to one clause of that text, and the text states no other cause. [R1]
depends_on: []
budget: 25
tdd: false
diagnosis:
  root_cause: "T1-BUG-PROPERTY-INDEX took each cited test from the tests that name the card or that its merge commit added, and checked it by name against the cause. No step put the cause's defect back and ran the test. So four rows cite a test of a shared helper or unit that passes with the callers' defect put back (T0-ATTEMPT-NUMBER, T0-MERGE-TOKEN-ONE, T0-SHIP-QUOTA-RESET, T0-WORKTREE-PATH-ONE). One cites a test that gives only a valid view (T0-MERGED-VIEW-CHECK), and one cites a run test for a doc cause (T0-SESSION-IDENTITY-3). Five rows fold a second cause of their root_cause into the first (T0-DOCTOR-BASE-SYNC-2, T0-DONE-GOAL-TERMINAL, T0-EVAL-CHECKOUT-BUSY-2, T0-RELEASE-0-2-0, T0-WORKTREE-PATH-ONE)."
  same_class: "The helper-test form: the index holds two rows of cards that replaced a copy with one shared helper, T0-MERGE-TOKEN-ONE and T0-WORKTREE-PATH-ONE, and both are here (`git grep -n -E '\"card\":\"[A-Z0-9-]*-ONE' docs/reliability/bug-properties.json` also finds T0-VALIDATE-ONE-CARD, which validates one card). The other 218 rows are not read again. Owner instruction of 2026-12-11: the smallest contract that closes the 11 findings of R3 decision 4. The four decisions found 13, 6, 4 and 11 findings, each on rows the decision before had not named."
sweep: "Main 3f5b4f13. Each line number of issue 992 names the same row on main as on candidate 4a42d059: 32, 71, 80, 83, 142, 143, 176, 196, 216, 248 (248 twice). Each mutant text occurs once in its file, and the three found by `git grep` occur once under src/. The searches of section None find only direct calls of the helpers in tests/infra/ship.test.ts, the export list tests/surface/public-surface.txt, and no test that holds either docs/OPERATIONS.md sentence. `tests/surface/bug-properties.test.ts` reads test names as written, so a template name keeps its `${why}`."
forbid: [network, credentials, a change under src/ or tests/, a change to a row outside table Rows]
non_goals:
  - "a re-read of the other 218 rows or a revert check of their tests: a finding on another row becomes a follow-up issue"
  - "a class, file, test or reason of a cause that table Rows marks kept"
  - "a new test, a schema field that records a mutant, or a script that runs the mutants: the revert check is evidence of this card, not a gate; a cause that no test catches records `none`"
  - "rows for the merged cards that acceptance 3 of T1-BUG-PROPERTY-INDEX prints as missing (12 at 3f5b4f13)"
  - "a changelog fragment: no behaviour changes"
hygiene: "Issue 992, the 11 findings of T1-BUG-PROPERTY-INDEX R3 decision 4, which the owner deferred on 2026-12-09. Data only, no RED (`tdd: false`), as T0-SMALL-ISSUES-967-986-1015; acceptance 3 is the proof. Prototype on a scratch worktree detached at 3f5b4f13: `git diff --numstat` 10 added, 10 deleted, one line a row; budget 25 adds 25%. M1, M9 and M15 sit in a file that a move-card lane is splitting: each is found by its text with `git grep -n -F -- src`, and this card changes no file under src/. Restore each mutated file from a copy taken before the edit. Codex gpt-6-astra round 1: AGREE, no required change; it accepted one cause and one mutant for each multi-site cause, `none` for the N1 cause of T0-RELEASE-0-2-0, and the text lookup of M1, M9 and M15. After round 1 the None searches also name the export list tests/surface/public-surface.txt; round 2 confirmed that edit."
---

# T0-BUG-PROPERTY-ROWS

Issue: 992

## Deliverable
Ten rows of `docs/reliability/bug-properties.json` list each cause that their card's `root_cause` states. Each covered cause cites a test that fails when that cause's defect is put back.

## Context
R3 decision 4 of T1-BUG-PROPERTY-INDEX blocked on 11 row-level findings (F1 to F11 below, in the order of issue 992). The owner deferred them so the index could ship. The four decisions found 13, 6, 4 and 11 findings, each on new rows.

This card fixes the 11 findings and makes each of the ten rows checkable by two rules:
- One cause an entry: each cause maps to one clause of the card's `root_cause` (acceptance 6).
- Revert check: an `example` cause has a mutant that puts its defect back; its test passes without the mutant and fails with it (acceptance 3 and 4). A cause that no test catches records `none` and names the missing check.

The rules apply to every cause of the ten rows, the kept causes too. The other 218 rows are out of scope.

### Rows
Causes in row order. A test is named by a prefix that is unique in its file; the row holds the full name. "Kept" means as on main.

| Card | # | Class | Coverage | File | Test prefix, or what the reason states | Finding |
|---|---|---|---|---|---|---|
| T0-ATTEMPT-NUMBER | 1 | C15 | example | tests/scenarios/dispute-running-attempt.test.ts | `T0-ATTEMPT-NUMBER: BUILD names its attempt` | F7 |
| T0-DOCTOR-BASE-SYNC-2 | 1 | N2 | example | tests/infra/base-sync.test.ts | `two local commits not on origin are ahead 2` | kept |
| | 2 | N2 | example | tests/surface/templates.test.ts | `T0-DOCTOR-BASE-SYNC acceptance 4 and 5` | F2 |
| T0-DONE-GOAL-TERMINAL | 1 | C13 | example | tests/surface/orch-cli.test.ts | `orch counts no running lane for a claim bound to a DONE goal` | kept |
| | 2 | C17 | example | tests/scenarios/resume-done-goal.test.ts | `T0-DONE-GOAL-TERMINAL acceptance 2: a resume with no revision on a DONE goal with terminal true` | F3 |
| T0-EVAL-CHECKOUT-BUSY-2 | 1 | C12 | example | tests/surface/evals.test.ts | `T0-EVAL-CHECKOUT-BUSY-2 acceptance 1` | kept |
| | 2 | N2 | example | tests/infra/update-json.test.ts | `exclusive create ('wx'), sleepSync and Atomics.wait appear only` | F4 |
| T0-MERGE-TOKEN-ONE | 1 | C13 | example | tests/surface/task-ps1-argv.test.ts | `T0-MERGE-TOKEN-ONE acceptance 4` | F8 |
| | 2 | C13 | none | | the token parser copy: no test reads whether `GitHubShipPath.readMergeToken` calls `readMergeTokenFile` | F8 |
| | 3 | C13 | none | | the token text copy: no test reads whether the GitHub writer takes its text from `formatMergeToken` | F8 |
| T0-MERGED-VIEW-CHECK | 1 | C13 | example | tests/scenarios/merge-unconfirmed.test.ts | `T0-MERGED-VIEW-CHECK acceptance 1` | F9 |
| T0-RELEASE-0-2-0 | 1 | N2 | example | tests/surface/release-version.test.ts | `CHANGELOG.md holds the release section` | kept |
| | 2 | N1 | none | | the 69 test files' cut: no test checks how a test file reads the changelog | F5 |
| T0-SESSION-IDENTITY-3 | 1 | C11 | example | tests/infra/journal.test.ts | `session precedence: AIDLC_SESSION` | kept |
| | 2 | C16 | example | tests/surface/hooks.test.ts | `verify-before-done lists only the cards of the acting session` | kept |
| | 3 | C18 | example | tests/surface/hooks.test.ts | `verify-before-done keeps listing runs when a card lease record cannot be read` | kept |
| | 4 | N2 | none | | the goal takeover promise: no test reads that sentence | kept |
| | 5 | C18 | example | tests/scenarios/two-windows.test.ts | `T0-SESSION-IDENTITY-2: card status prints the lease` | kept |
| | 6 | N2 | none | | the `ownerGeneration` precondition: no test reads that sentence; the run test of the unprepared case checks the refusal | F1 |
| T0-SHIP-QUOTA-RESET | 1 | C13 | example | tests/scenarios/t0-flow.test.ts | `T0-SHIP-QUOTA-RESET (issue 54): a ship-path quota wait` | F10 |
| T0-WORKTREE-PATH-ONE | 1 | C13 | example | tests/surface/worktree-path-once.test.ts | `acceptance 1: under src/` | F6 |
| | 2 | C13 | none | | the verdict reader copy: no test reads whether both `readVerdict` methods call `readVerdictFile` | F11 |

T0-ATTEMPT-NUMBER and T0-SHIP-QUOTA-RESET each state one cause with several sites. T0-ATTEMPT-NUMBER: a directive names a running attempt by its record number. T0-SHIP-QUOTA-RESET: `ReviewQueue.hold` returned only the request, so no caller read the pool reset. T0-MERGED-VIEW-CHECK states one cause with two uses of the unchecked view.

### Mutants
Replace the text with the new text in the file named, or in the file under src/ that `git grep -n -F "<text>" -- src` finds. Run `node --test --test-name-pattern="<pattern>" <test file>`, the test file of the cause.

| Id | Cause | File | Text | New text | Pattern | Defect put back |
|---|---|---|---|---|---|---|
| M1 | T0-ATTEMPT-NUMBER 1 | git grep | `let attemptNo = ladderNumber(episode, attemptIndex);` | `let attemptNo = attemptIndex + 1;` | `T0-ATTEMPT-NUMBER: BUILD names its attempt` | BUILD names a running attempt by its record number |
| M2 | T0-DOCTOR-BASE-SYNC-2 1 | src/probes/base-sync.ts | `ahead === 0 && behind === 0` | `behind === 0` | `two local commits not on origin are ahead 2` | doctor reads a main with unpublished commits as in sync |
| M3 | T0-DOCTOR-BASE-SYNC-2 2 | both aidlc-loop SKILL.md copies | `, then push main.` | `.` | `T0-DOCTOR-BASE-SYNC acceptance 4 and 5` | entry check 1 does not say to push main |
| M4 | T0-DONE-GOAL-TERMINAL 1 | src/cli/main.ts | `'missing' : goalEnded(goal)` | `'missing' : goal.terminal` | `orch counts no running lane for a claim bound to a DONE goal` | orch reads the `terminal` field alone |
| M5 | T0-DONE-GOAL-TERMINAL 2 | src/loop/controller.ts | `goal.state === 'DONE' && !carries` | `false` | `a resume with no revision on a DONE goal with terminal true` | a resume with no revision reopens a DONE goal |
| M6 | T0-EVAL-CHECKOUT-BUSY-2 1 | src/evals/runner.ts | `!code \|\| !BUSY_CODES.has(code) \|\| now() - start >= REMOVE_LIMIT_MS` | `true` | `T0-EVAL-CHECKOUT-BUSY-2 acceptance 1` | a busy remove is not retried |
| M7 | T0-EVAL-CHECKOUT-BUSY-2 2 | src/evals/runner.ts | `new Promise<void>((resolve) => setTimeout(resolve, ms))` | `void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)` | `sleepSync and Atomics.wait appear only` | the retry waits with `Atomics.wait`, as the predecessor did |
| M8 | T0-MERGE-TOKEN-ONE 1 | src/delivery/github-ship.ts | `mergeTokenPath(this.options.mainRoot, cardId)` | `path.join(this.options.mainRoot, '.git', 'scaffold-merged', cardId)` | `T0-MERGE-TOKEN-ONE acceptance 4` | the GitHub path builds the token path itself |
| M9 | T0-MERGED-VIEW-CHECK 1 | git grep | `else if (answered) mergeVerified = answered.state === 'MERGED' && (!sha \|\| answered.headRefOid === sha);` | the same with each `answered` replaced by `view` | `T0-MERGED-VIEW-CHECK acceptance 1` | the merged arm verifies on the unchecked view |
| M10 | T0-RELEASE-0-2-0 1 | CHANGELOG.md | the line `## 0.2.0 - 2026-11-14` | nothing | `CHANGELOG.md holds the release section` | no release section above 0.1.0 |
| M11 | T0-SESSION-IDENTITY-3 1 | src/state/journal.ts | `env[ENV_NAMES.claudeSession]` | `env['CLAUDE_SESSION_ID']` | `session precedence: AIDLC_SESSION` | the session is read from a variable Claude Code never sets |
| M12 | T0-SESSION-IDENTITY-3 2 | src/hooks/index.ts | `if (!lease \|\| lease.released) return true;` | `return true;` | `verify-before-done lists only the cards of the acting session` | verify-before-done ignores the lease owner |
| M13 | T0-SESSION-IDENTITY-3 3 | src/hooks/index.ts | `${cardId}: ${readErrorCode(err)}` | `${cardId}: ${String((err as Error).message)}` | `never quotes the file` | the unreadable-lease note quotes the error text, which quotes the file |
| M14 | T0-SESSION-IDENTITY-3 5 | src/cli/main.ts | `out(c, { ...run, lease },` | `out(c, { ...run },` | `card status prints the lease next to the run` | card status prints no lease |
| M15 | T0-SHIP-QUOTA-RESET 1 | git grep | `holdUntil = this.queue.heldUntil(goal.reviewPool, holdUntil, now);` | nothing | `a ship-path quota wait names the later reset` | the ship-path wait ignores the pool reset |
| M16 | T0-WORKTREE-PATH-ONE 1 | src/delivery/ship.ts | `return cardWorktreePath(this.opts.worktreeRoot, cardId);` | `return path.join(this.opts.worktreeRoot, cardId);` | `the one two-argument path.join with a card id` | a caller joins the worktree root with the card id itself |

### None
- T0-MERGE-TOKEN-ONE 2 and 3: `git grep -n -E "readMergeTokenFile|formatMergeToken" -- tests` finds only direct helper calls in tests/infra/ship.test.ts and the names in the export list tests/surface/public-surface.txt. A restored copy that reads and writes the same bytes passes every test; card acceptance 9 was reviewer-verified.
- T0-WORKTREE-PATH-ONE 2: `git grep -n readVerdictFile -- tests` finds only tests/infra/ship.test.ts acceptance 4, a direct call, and the name in tests/surface/public-surface.txt. Card acceptance 10 was reviewer-verified.
- T0-RELEASE-0-2-0 2: `git grep -n changelogSince010 -- tests` finds imports, calls and `tests/infra/changelog.test.ts`, which tests the helper alone. No test reads how a test file cuts the changelog. That card names this check a non-goal (its same_class).
- T0-SESSION-IDENTITY-3 4 and 6: `git grep -n -F "does not touch card leases" -- tests` and `git grep -n -F "is not continued this way" -- tests` find nothing.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/bug-properties.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes; items 3 to 6 hold.

## Draft evidence
| Check | Result |
|---|---|
| Prototype diff, `git diff --numstat` on a scratch worktree at 3f5b4f13 | 10 added, 10 deleted, docs/reliability/bug-properties.json only |
| Rows after the prototype | 10 rows, 22 causes: 16 `example`, 6 `none` |
| Mutants M1 to M16 on the prototype | 16 of 16: exit 0 without the mutant, exit 1 with it, the cited test failing. M9 fails 2 of the 5 acceptance 1 cases (another PR MERGED at the candidate; no number). M3 fails on "entry check 1 says to push main after the commit" with both copies edited |
| Prototype, the DoD command with this card in place | exit 0; check:tree 459 pass, 0 fail; `tests/surface/bug-properties.test.ts` 4 pass, 0 fail; `_local/issue-cards-2026-12-11c/992/dod.txt` |
| Recheck at main 8f47533d (T1-RUNNER-SPLIT-COMMON-FORMAL merged) | the index file is unchanged; the texts of M1, M9 and M15 still occur once under src/; M1, M9 and M15 rerun: exit 0 without, exit 1 with; the DoD exits 0 (check:tree 459 pass, card test 4 pass; `dod-8f47533d.txt`) |
| `node bin/aidlc.js cards validate --worktree --card T0-BUG-PROPERTY-ROWS` | exit 0, `"blocking": []`; one warn finding `[CARD-TIER] tier=S` |
| Prototype diff, mutant list and results | `_local/issue-cards-2026-12-11c/992/proto-992.diff`, `mutants.json`, `mutants-result.jsonl` |

## Attempt evidence
Candidate 65e9dec2 on main 55fad5ea.

| Check | Result |
|---|---|
| Rows | the prototype diff applies unchanged; 10 lines changed, all in the ten rows; 22 causes in the order of table Rows; 9 kept causes byte-identical to main |
| DoD, `npm run typecheck && node --test tests/surface/bug-properties.test.ts` | exit 0; check:tree 459 pass, 0 fail; card test 4 pass, 0 fail |
| Mutant texts | M1, M9 and M15 each occur once under src/, in src/loop/card-runner.ts; every other text occurs once in its named file |
| Revert check, scratch worktree detached at 65e9dec2 | 16 of 16: exit 0 without the mutant, exit 1 with it, and each failing test is the cited one; each file restored from its copy, `git status` clean after each |
| M9 | 3 pass, 2 fail of the 5 acceptance 1 cases: another PR MERGED at the candidate; no number |
| M3 | both SKILL.md copies edited; the cited test fails |
| Guard sweep | no guard added: the change is data in one JSON file, and the revert check is its proof |
