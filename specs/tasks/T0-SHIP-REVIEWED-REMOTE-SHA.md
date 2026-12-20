---
id: T0-SHIP-REVIEWED-REMOTE-SHA
title: "A remote ship over real git puts the reviewed card commit on a local bare origin before gh pr merge (issue 1103)"
status: todo
branch: T0-SHIP-REVIEWED-REMOTE-SHA
worktree: D:\wt\AIDLC\T0-SHIP-REVIEWED-REMOTE-SHA
allow_paths:
  - tests/infra/github-ship-remote.test.ts
  - specs/tasks/T0-SHIP-REVIEWED-REMOTE-SHA.md
dod_command: npm run typecheck && node --test tests/infra/github-ship-remote.test.ts tests/infra/ship-remote.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a remote-mode `GitHubShipPath` ships the `localRemote` card over real git with a pass verdict bound to the card commit, the ship shall end `merged` with that commit as its merge token tip.
  - R2. In that ship, the test's `gh pr merge` stub shall run once and exit 0 only while the origin's `refs/heads/T1-A` names the reviewed commit, which differs from the main checkout HEAD.
  - R3. The test shall script only `gh` calls.
  - R4. Every `git` call of the ship shall run through `runSync` against the fixture.
  - R5. The card shall change no file under `src/` and no existing test file.
acceptance:
  - 1. `T0-SHIP-REVIEWED-REMOTE-SHA acceptance 1` of `tests/infra/github-ship-remote.test.ts` passes on unchanged `src/`. [R1] [R2] [dod arm 2]
  - 2. Attempt evidence: each of the mutants M1 and M3 to M7 of the Mutants table, applied alone to the candidate, fails item 1; M6 and M7 pass main's GitHubShipPath tests. [R1] [R2]
  - 3. The typecheck is clean, `check:tree` included, and the fixture self-check passes. Reviewer-verified against the diff: R3 to R5. [R3] [R4] [R5] [dod arm 1] [dod arm 2]
depends_on: [T0-SHIP-LOCAL-REMOTE-FIXTURE]
budget: 50
tdd: false
resources: [ship-gh-script]
sweep: "On 66f19554 `git grep -ln GitHubShipPath -- tests` finds 18 test files, 453 tests. Two run real git: ship-effect-unknown.test.ts:312 in local mode, and review-rule-ship.test.ts:431, which stops before any push. No test pushes to a real origin. github-ship.test.ts pins the push by its argv prefix `git push -u origin T1-A` (:1812) and its cwd (:1072), not by its effect."
forbid: [network]
non_goals:
  - "a push from the main checkout (M2): the linked worktree shares the card branch, so the origin cannot tell the two apart; `acceptance 1 and 3` of github-ship.test.ts asserts the cwd (:1072)"
  - "`publish` (github-ship.ts:418), which pushes the scanned sha from the worktree: it needs a secret scan; a follow-up issue if wanted"
  - "a CI resume, a retained PR, a draft or a red CI gate over real git: the scripted tests cover them"
hygiene: "Issue 1103 item 2, audit of 34684061. tdd false: the test pins what main does, so no RED exists on main. Mutants M1 to M7 replace RED: run each alone with the DoD test and main's 18 GitHubShipPath files. No behaviour of aidlc changes, so no changelog fragment and no document change."
doc_sync: none
---

# T0-SHIP-REVIEWED-REMOTE-SHA

Issue: 1103

## Deliverable
A remote-mode `GitHubShipPath` ship over the `localRemote` fixture runs real git and scripted `gh`. Its `gh pr merge` stub merges only while the bare origin's card branch names the reviewed commit.

## Decision
The owner kept item 2 of issue 1103 open on 2026-12-18: a real push to a local bare remote. The issue comment on PR 1147 records that ruling. FINAL-REPORT.md carried "#1103 item 2" as an owner item. On 2026-12-20 the owner asked for Codex's solutions on all open issues. Codex's solution for #1103 is the decision: class READY, T0-SHIP-LOCAL-REMOTE-FIXTURE first, then this card. The instruction reopens the held item, and the solution settles its design. The issue's own mutant, the push run from `worktreeRoot`, fails here because that root lies in no checkout.

## Test
The test writes `.review/T1-A.json` with `verdict` `pass` and `sha` the card commit. Its runner sends `git` to `runSync` and `gh` to a `scriptedRunner`. The script answers the login, an empty PR list, PR 42, one green check run, the merge stub and a MERGED view at the card commit. The stub records `remoteSha()` at each call. The ship runs with `ciTimeoutMs: 0` to avoid a long CI wait. A green check read passes the gate before the deadline check.

## Mutants
Each mutant changes the push at `src/delivery/github-ship.ts:606` on 66f19554.

| Id | Change | Item 1 | Main's 453 tests |
|---|---|---|---|
| M1 | `cwd: this.options.worktreeRoot` (the issue's) | fails: `push-failed`, not a git repository | 1 fails (:1072) |
| M2 | `cwd: this.options.mainRoot` | passes (non-goal) | 1 fails (:1072) |
| M3 | pushes `base` | fails: `merge-failed` | 1 fails (:1812) |
| M4 | pushes `${base}:refs/heads/${req.cardId}` | fails: `merge-failed` | 1 fails (:1812) |
| M5 | `--dry-run` before `-u` | fails: `merge-failed` | 1 fails (:1812) |
| M6 | `--dry-run` after the branch | fails: `merge-failed` | all pass |
| M7 | pushes `${req.cardId}~1:refs/heads/${req.cardId}`, the base commit | fails: `merge-failed` | all pass |

M6 and M7 keep the argv prefix and the cwd, so only a real origin shows that the push did not deliver the reviewed commit.

## Order with other cards
This card depends on T0-SHIP-LOCAL-REMOTE-FIXTURE. It adds one new file and shares no hunk with the issue 1116 cards. Its script answers each `gh` call of a green remote ship. A card that adds such a call gets exit 127 from the script and breaks this test. In Codex's #1116 solution, T0-SHIP-CI-OBSERVATION changes the `gh` calls of `github-ship.ts`. This card carries `resources: [ship-gh-script]`, and that card needs the same entry, so the two never run in parallel. The later lane updates the script of this test.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype adds 40 lines in one file. That leaves 59 for run records and R3 repairs. Recent card PRs wrote 30 to 46 lines of run records. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship-remote.test.ts tests/infra/ship-remote.test.ts
```
- Expected exit code: 0
- Assertion: item 1 and the fixture self-check pass, and the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1103/` on 66f19554 with `proto-A.diff` applied, Windows 11, Node 22.23.1, git 2.56.1: DoD exit 0 (`dod-b.txt`). The Mutants table is the sweep of `mutants-b.txt` (main's tests) and `mutants-b-new-r2.txt` (item 1 on the final test), run by `mutants-b.sh`. Prototype: `proto-B.diff`.

## PR summary
### What
A new test ships a card in remote mode over real git, with only `gh` scripted. Its `gh pr merge` stub merges only while the bare origin holds the reviewed commit.
### Why / Intent
Issue 1103 item 2: no test pushed to a real origin. Two push mutants kept the argv prefix and the cwd, and every existing test passed.
### How / Behaviour
`tests/infra/github-ship-remote.test.ts` uses the `localRemote()` fixture. Its runner sends `git` to `runSync` and `gh` to a `scriptedRunner`.
### System impact
Test code only. No aidlc behaviour changes.
CLI/API/state compatibility: Not applicable: no command, option or record changes.
Performance and resource lifetime: one temporary root per run; the test removes it.
Concurrency and locking: `resources: [ship-gh-script]` keeps cards that change the `gh` calls of a ship out of parallel runs.
### Security
Permissions and trust boundaries: Not applicable: the test writes only under its temporary root.
Untrusted input: Not applicable: test code only.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
Mutants M1 and M3 to M7 of the push each fail the new test. M6 and M7 pass all existing GitHubShipPath tests.
Failure cases: a push of the wrong commit, of no commit, or from a non-checkout fails the merge stub.
Evidence and verification limits: DoD passed on Windows 11. Linux runs in CI only.
### Risk
Low: one new test file.
Failure and detection: a new `gh` call in a ship gets exit 127 from the script, and the test fails.
Rollback and state recovery: revert the commit. No state is left.
### Ownership
Card T0-SHIP-REVIEWED-REMOTE-SHA, goal g-20261220091417-5899da, issue 1103.
### Docs
Not applicable: no behaviour of aidlc changes.

## Attempt evidence
RED: exempt, `tdd: false`; the mutants stand in. Guard sweep: the stub's `=== f.sha` check, loosened to always merge, still fails M3 to M7 at `deepEqual(atMerge, [f.sha])`. Equivalent: the assertion repeats the guard.
On c5a2d262, M3 to M5 fail main's `every subprocess call of the ship carries a timeout`, not `:1812`; M1 and M2 fail `acceptance 1 and 3`.

| Item | Proof | Result |
|---|---|---|
| 1 | DoD: `github-ship-remote.test.ts` acceptance 1 | pass |
| 2 | M1 `push-failed`, not a git repository; M3 to M7 `merge-failed`; M2 passes; M6 and M7 pass main's 453 tests | pass |
| 3 | DoD: typecheck and `check:tree`; fixture self-check; R3 to R5 by diff | pass; reviewer |
