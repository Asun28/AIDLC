---
id: T0-SHIP-MERGE-QUEUE
title: "A GitHub merge that GitHub holds in its merge queue is a CI wait marked queued, which card next observes without a second push or merge until the PR is MERGED, leaves the queue or the card deadline passes (issue 1118)"
status: todo
branch: T0-SHIP-MERGE-QUEUE
worktree: D:\wt\AIDLC\T0-SHIP-MERGE-QUEUE
allow_paths:
  - src/probes/gh.ts
  - src/delivery/github-ship.ts
  - src/delivery/ship.ts
  - src/core/types.ts
  - src/loop/card-ship.ts
  - src/loop/card-ship-result.ts
  - tests/scenarios/merge-queue.test.ts
  - changelog.d/T0-SHIP-MERGE-QUEUE.md
  - specs/tasks/T0-SHIP-MERGE-QUEUE.md
dod_command: npm run typecheck && node --test tests/scenarios/merge-queue.test.ts tests/scenarios/ci-wait-resume.test.ts tests/infra/github-ship-sentinels.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `gh pr merge` exits 0 and the PR view after it is not MERGED, `GitHubShipPath` shall read the PR's `isInMergeQueue` with `gh api graphql`, and end `[SHIP-MERGE-QUEUED]` only when it reads exactly `true`.
  - R2. When a ship ends `[SHIP-MERGE-QUEUED]`, the card runner shall store WAIT with `ciWait` on that PR, candidate, base and owner generation, marked `queued: true`, and record no stop.
  - R3. When `card next` resumes a `ciWait` marked queued on an OPEN PR at the candidate's head, `GitHubShipPath` shall push nothing, run no CI gate and start no `gh pr merge`. A queue read of `true`, or a failed read, keeps the wait.
  - R4. When the queue read after the merge gives anything but `true`, or fails, `GitHubShipPath` shall end `[SHIP-MERGE-FAIL]` as before, and the card stops.
  - R5. When a queued PR is OPEN at the candidate's head and the queue read gives anything but `true`, the resume shall end `[SHIP-MERGE-FAIL]`, naming that the PR left the merge queue without a merge.
  - R6. `changelog.d/T0-SHIP-MERGE-QUEUE.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/merge-queue.test.ts`, new, acceptance 1. CardRunner ships card T1-QUEUE through `GitHubShipPath` with scripted git and gh, checks green. `gh pr merge` exits 0, the view reads PR 42 OPEN at the candidate head, and `gh api graphql` reads `isInMergeQueue: true`. `card next` gives `wait`, state WAIT, no stop and `ciWait.queued` true. The one GraphQL call passes owner `o`, name `r`, number 42 and a query of `isInMergeQueue`. Two more calls, the read `true` and then failed, give `wait`. With PR 42 MERGED, `card next` gives `close` with `mergeVerified` true. There is one `git push` and one `gh pr merge` in all. A new runner serves each call. RED on 828b45cf: the first call gives `stop`, STOP/tool, `unclassified ship outcome` on `[SHIP-MERGE-FAIL]`, PR 42 `state OPEN after merge`. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, acceptance 2. PR 42 MERGED at once gives `close`. Rows with `isInMergeQueue` false, null, the string `'true'`, and a failed read: `card next` gives `stop`, with `mergeVerified` false and no `ciWait`. Passes on 828b45cf; fails under M2 and M3 of item 4. [R1] [R4] [dod arm 2]
  - 3. Same file, acceptance 3. After the queued wait of item 1, three rows. The read gives false: `stop` naming `left the merge queue of main without a merge`. PR 42 moves to head `e`x40: `stop` naming `is OPEN at e...e into main`. The clock passes the card deadline: `stop` naming `admission deadline`. Each row keeps `mergeVerified` false, one merge and one push. RED on 828b45cf: the first call already stops on `[SHIP-MERGE-FAIL]`, PR 42 `state OPEN after merge`, so the first row's text does not match. [R5] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and the named tests fail. M1 no queue read after the merge: items 1 and 3. M2 a failed read after the merge counts as queued: item 2. M3 any truthy `isInMergeQueue` counts: item 2. M4 the resume skips the queue read: item 1. M5 a failed resume read counts as an eviction: item 1. M6 an evicted PR merged again: item 3. M7 the resume request without `queued`: items 1 and 3. M8 the wait stored without `queued`: items 1 and 3. M9 a queued resume ends the wait: item 1. M10 the sentinel unmapped: items 1 and 3. M11 the schema without `queued`: items 1 and 3. M12 a queued result not a wait: items 1 and 3. [R1] [R2] [R3] [R4] [R5]
  - 5. Existing tests. No existing line of a test file changes. Every test of `tests/scenarios/ci-wait-resume.test.ts` passes; a resume request carries no `queued` key unless the wait is queued. Every test of `tests/infra/github-ship-sentinels.test.ts` passes with `[SHIP-MERGE-QUEUED]` in `GITHUB_SHIP_FAILURES`. [R3] [dod arm 2]
  - 6. The changelog fragment meets R6, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 147
tdd: true
diagnosis:
  root_cause: "`GitHubShipPath` accepts exit 0 of `gh pr merge --squash --match-head-commit` (src/delivery/github-ship.ts:664) and then requires MERGED at once (:708). An OPEN view ends `[SHIP-MERGE-FAIL]`, also when GitHub has put the PR in its merge queue. `GhProbe.prView` (src/probes/gh.ts:131-138) asks for no queue field; gh 2.87.0 `pr view --json` offers none, and GraphQL `isInMergeQueue` holds it. `applyShipResult` makes `merge-failed` a final STOP/tool (src/loop/card-ship-result.ts:460, :488-490)."
  same_class: "The CI resume (src/delivery/github-ship.ts:545-546) takes an OPEN PR at the candidate's head back to the CI gate and a new `gh pr merge`; a queued PR would be merged again, so R3 reads the queue first. A queued `resumeCi` result would end the CI wait (src/loop/card-ship-result.ts:211); R2 keeps it. The `merge-unconfirmed` reconciliation (src/loop/card-ship-result.ts:276) and the scaffold path read no queue (non_goals). `aidlc card adopt-merge` still records a merge made outside the loop."
sweep: "Base: origin/main 99a0ebf7. Lines read with `git show` and `grep -n` on it. The prototype ran on 828b45cf; no file on these paths changed between the two. The prototype ran tests/infra/github-ship-sentinels.test.ts, ship.test.ts, github-ship.test.ts, github-ship-merge-refused.test.ts, github-ship-draft-ready.test.ts, github-ship-resume-draft-ready.test.ts, gh.test.ts, tests/scenarios/ci-wait-resume.test.ts, ci-narrative.test.ts, ship-failure-text.test.ts, adopt-merge-stopped-goal.test.ts, merge-unconfirmed.test.ts, card-state-stored.test.ts, tests/surface/public-surface.test.ts and card-runner-family.test.ts: 574 pass, 0 fail. The full suite gave 8569 pass, 2 fail; both passed on a rerun. tests/surface/card.test.ts had read a stale copy of this card. The orch-cli.test.ts test `timeout` failed under load (ENOENT pids.json) and passed alone. `card-ship-result.ts` grows from 49021 to 49958 bytes, under the cap of rule A9. The wait is written through `finish`, so T0-WAIT-TOKEN-ONCE keeps one WAIT save. Overlap: T0-RELEASE-TERMINAL-REPLAY (registered) holds src/core/types.ts, where this card changes one line, the `ciWait` schema. T0-CI-RERUN-ATTEMPT (issue 1117) and T1-R3-PANEL hold src/loop/card-ship-result.ts. Run each in a separate lane."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/"
non_goals:
  - "option B of the issue: detecting a required merge queue before the merge"
  - "a queue read on the scaffold ship path or in the `merge-unconfirmed` reconciliation"
  - "a second merge after an eviction: the card stops, and a person decides with `card continue` or `card adopt-merge`"
  - "the stop reason and finality of `[SHIP-MERGE-FAIL]`, kept as before"
hygiene: "Issue 1118, option A of the issue, which it recommends. The queue is read with `gh api graphql` because `gh pr view --json` has no queue field. After the merge, only an exact `true` admits the wait, so an unexplained OPEN still stops. While queued, a failed read keeps the wait, which the card deadline bounds. Prototype on 828b45cf: 117 changed lines outside the card file (src 33, the test file 86, the fragment 1). Budget 147 is 125% of 117, rounded up. RED, Windows, Node 22.23.1: `node --test tests/scenarios/merge-queue.test.ts` exits 1, 2 of 3 tests fail. Item 1: deepStrictEqual gets ['stop', 'STOP', {reason: 'tool', detail: 'unclassified ship outcome (exit 1): ... PR #42 state OPEN after merge'}], expected ['wait', 'WAIT', undefined, true]. Item 3: the narration does not match /left the merge queue of main without a merge/. Each mutant of item 4 failed its named tests. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (card-ship.ts and card-ship-result.ts are card-runner files: run the tests `cards impact` lists, tests/surface/card-runner-family.test.ts included, before R3); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T1-TEXT-PILOT-EGRESS (tests check what the runner does with the queue read, not only the stored flag); T0-BASE-SYNC-CLEAN-MERGE (the new tests spawn no git process)."
doc_sync: "docs/OPERATIONS.md, Ship gates (GitHub ship path), after the paragraph on a merge GitHub refuses (line 924): state the queue read after the merge, the queued CI wait, the observe-only resume and the stop on eviction. docs/ARCHITECTURE.md, the `GitHubShipPath` entry (line 248) and the card runner outcome map (line 260): `merge-queued` -> WAIT with `ciWait.queued`. changelog.d/T0-SHIP-MERGE-QUEUE.md."
---

# T0-SHIP-MERGE-QUEUE

Issue: 1118

## Deliverable
A merge that GitHub holds in its merge queue becomes a CI wait marked queued, not a final tool stop. Each `card next` observes the queue without a push, CI gate or merge. The card closes once the PR is MERGED. It stops when the PR leaves the queue unmerged, moves head or passes the card deadline.

## Context
On a base that requires a merge queue, `gh pr merge` exits 0 and the PR stays OPEN while it waits. The GitHub ship path reads the PR at once, sees OPEN and stops the card as a final tool failure. The user must then track the PR and adopt the merge by hand. The fix keeps option A of the issue in its smallest form. After an OPEN view, the path reads GraphQL `isInMergeQueue`. Exactly `true` stores the existing CI wait with a `queued` flag. A resume of that wait reads the PR and the queue only. An unexplained OPEN still stops, and an evicted PR is never merged again.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/merge-queue.test.ts tests/scenarios/ci-wait-resume.test.ts tests/infra/github-ship-sentinels.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 828b45cf items 1 and 3 fail as each states. Item 5 holds every existing test of the DoD files.

## Attempt evidence

Attempt 1, base origin/main efe80d79, Windows, Node 22. PRs 1148, 1161 and 1173 changed `src/loop/card-ship-result.ts` and `src/core/types.ts` after 828b45cf. Each cited line and statement of the diagnosis still holds: `gh pr merge` handling at src/delivery/github-ship.ts:680, the MERGED check at :707-708, the resume refusal at :545, `prView` at src/probes/gh.ts:131, `endsWait` at src/loop/card-ship-result.ts:211, `merge-failed` at :468. The prototype patch applied with one line of offset. RED commit 7c7ee435: `node --test tests/scenarios/merge-queue.test.ts` exits 1, 2 of 3 tests fail. Item 1 gets STOP/tool `unclassified ship outcome` on `[SHIP-MERGE-FAIL]`, `PR #42 state OPEN after merge`. Item 3 gets the same narration, which does not match `left the merge queue of main without a merge`. Item 2 passes on the base.

Attempt 2 repairs R3 decision 1, finding F1 (missing-queue-read-assertion). Acceptance 1 checked the GraphQL calls only before the two resumes, so a resume that kept the wait without a read passed. The test now asserts that each resume makes one or more new reads, each the read of PR 42. A failed read makes up to three calls, because the PR read probe retries a failed gh call. Input forms of the repair hunk: a read of `true` (one call) and a failed read (three calls), both in acceptance 1. The other sites of the class: acceptance 2 rows each end on the first read; acceptance 3 row 1 asserts the eviction text, which needs the read. M4b fails acceptance 1 and 3; M1 to M14 give the results of the table again on the attempt 2 copy.

Attempt 3 repairs R3 decision 2, finding F2 (missing-queued-ci-gate-assertion). The check-run read of the CI gate always answered green and was not counted, so a queued resume that ran the gate first passed. The fixture now counts check-run reads. Acceptance 1 and acceptance 3 assert one read in all: the one of the first ship. Input forms of the repair hunk: a queued resume that reads `true`, one whose read fails, and the eviction, moved head and deadline rows of acceptance 3. M16 moves the queued lines of `resumeCi` after `[CI-GATE-PASS]`: it passed under the attempt 2 test and fails acceptance 1 and 3 now. M1 to M14 give the results of the table again on the attempt 3 copy.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/merge-queue.test.ts`, acceptance 1, which since attempt 2 also asserts that each resume makes a new queue read of PR 42 | pass; RED on base as stated above |
| 2 | same file, acceptance 2 | pass on base and candidate; fails under M2, M3 and M13 |
| 3 | same file, acceptance 3 | pass; RED on base as stated above |
| 4 | guard sweep below, each mutant in a `git archive` copy of 62007470 with a node_modules junction | each mutant fails its named tests |
| 5 | `git diff origin/main...HEAD -- tests/` adds one new file only; `tests/scenarios/ci-wait-resume.test.ts` and `tests/infra/github-ship-sentinels.test.ts` in the DoD | pass |
| 6 | `changelog.d/T0-SHIP-MERGE-QUEUE.md`; `tests/surface/changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck` (check:tree included) in the DoD | pass |

Guard sweep (each loosened form, then the tests that failed):

| Mutant | Loosened form | Failed tests |
|---|---|---|
| M1 | no queue read after the merge | acceptance 1, acceptance 3 |
| M2 | a failed read after the merge counts as queued | acceptance 2 |
| M3 | any truthy `isInMergeQueue` counts | acceptance 2 |
| M4 | the resume skips the queue read and stops | acceptance 1 |
| M4b | the resume keeps the wait without a queue read (R3 decision 1, F1) | acceptance 1, acceptance 3 |
| M5 | a failed resume read counts as an eviction | acceptance 1 |
| M6 | an evicted PR merged again | acceptance 3 |
| M7 | the resume request without `queued` | acceptance 1, acceptance 3 |
| M8 | the wait stored without `queued` | acceptance 1, acceptance 3 |
| M9 | a queued resume ends the wait | acceptance 1 |
| M10 | the sentinel unmapped | acceptance 1, acceptance 3 |
| M11 | the schema without `queued` | acceptance 1, acceptance 3 |
| M12 | a queued result not a wait | acceptance 1, acceptance 3 |
| M13 | the queue read also on a MERGED view | acceptance 2 |
| M14 | the queue read on every resume, queued or not | 6 tests of tests/infra/github-ship.test.ts and tests/infra/github-ship-resume-draft-ready.test.ts (the resume tests script no `gh api graphql`, so the failed read keeps a wait) |
| M15 | the wait without the `run.candidate` and `run.ownerGeneration` check | equivalent: the ship path runs only with a bound candidate and owner generation, and the typecheck refuses the `ciWait` without them |
| M16 | the queued handling of the resume moved after the CI gate (R3 decision 2, F2) | acceptance 1, acceptance 3; it passed under the attempt 2 test |

Other checks on the candidate: the 22 test files of the card's sweep and of `cards impact` for the ship and CI wait paths (726 tests) pass. `src/loop/card-ship-result.ts` is 50477 bytes, under the 53000 bytes of rule A9; the card's sweep cited 49958 on 828b45cf, before PR 1161 added its lines. Changed lines outside the card file: 120 of budget 147 (src 33, the test file 86, the fragment 1).

## PR summary

### What
A GitHub merge that GitHub holds in its merge queue is now a CI wait, not a final tool stop. Each `aidlc card next` then only observes the queue until the PR is merged.

### Why / Intent
On a base with a required merge queue, `gh pr merge` exits 0 and the PR stays open. The loop read the PR at once, saw OPEN and stopped the card for good (issue 1118). Option B of the issue, detecting a required queue before the merge, is not taken.

### How / Behaviour
After an OPEN view, `GitHubShipPath` reads GraphQL `isInMergeQueue` through `GhProbe.prInMergeQueue`. Only an exact `true` ends `[SHIP-MERGE-QUEUED]`, which the card runner stores as a CI wait marked `queued`. A resume of that wait reads the PR and the queue only. It pushes nothing, runs no CI gate and starts no merge. Read the files in this order: src/probes/gh.ts, src/delivery/github-ship.ts, src/delivery/ship.ts, src/loop/card-ship.ts, src/loop/card-ship-result.ts, src/core/types.ts.

### System impact
Callers of the scaffold path and of the `merge-unconfirmed` reconciliation see no change.
CLI/API/state compatibility: `ciWait` gains an optional `queued: true`; an older record without it reads as before. The new outcome `merge-queued` and sentinel `[SHIP-MERGE-QUEUED]` are added.
Performance and resource lifetime: one `gh api graphql` call after an OPEN view, and one on each resume of a queued wait. No file or process stays open.
Concurrency and locking: the wait is written through the existing locked run update. A repeated `card next` makes the same read again.

### Security
Permissions and trust boundaries: the read uses the gh session the ship path already uses, and is read-only.
Untrusted input: the GraphQL reply is parsed as JSON, and only the literal `true` admits the wait. The owner, name and number pass as gh fields, not in the query text.
Secrets and personal data: no new data reaches logs or the pull request.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/merge-queue.test.ts` drives the card runner through `GitHubShipPath` with scripted git and gh.
Failure cases: a queue read of false, null, the string `'true'` or a failed read after the merge stops the card. After a queued wait, an eviction, a moved head and a passed deadline each stop it with no second merge.
Evidence and verification limits: the DoD passes on Windows, Node 22; CI runs the full suite. No real merge queue was used.

### Risk
Medium: the ship path's merge outcome changes.
Failure and detection: a queue that never merges the PR keeps the wait until the card deadline, which stops the card with `admission deadline`.
Rollback and state recovery: a revert restores the stop; a stored `queued` wait then resumes as a plain CI wait, so stop such a run first.

### Ownership
Card T0-SHIP-MERGE-QUEUE, issue 1118.

### Docs
docs/OPERATIONS.md (Ship gates) and docs/ARCHITECTURE.md (`GitHubShipPath` and the outcome map) at closure; changelog.d/T0-SHIP-MERGE-QUEUE.md.
