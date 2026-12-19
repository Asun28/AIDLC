---
id: T0-CHECK-PAGE-COMPLETE
title: "A check-run page with no `check_runs` array fails the whole read, so the ship gate never merges on the pages before it (issue 1222)"
status: todo
branch: T0-CHECK-PAGE-COMPLETE
worktree: D:\wt\AIDLC\T0-CHECK-PAGE-COMPLETE
allow_paths:
  - src/probes/gh.ts
  - tests/infra/gh.test.ts
  - tests/infra/github-ship.test.ts
  - tests/infra/exec-sync-tree.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-CHECK-PAGE-COMPLETE.md
  - specs/tasks/T0-CHECK-PAGE-COMPLETE.md
dod_command: npm run typecheck && node --test tests/infra/gh.test.ts tests/infra/github-ship.test.ts tests/infra/exec-sync-tree.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a `GhProbe.checkRuns` page has a missing, null or non-array `check_runs`, THEN `checkRuns` shall throw an error naming the page URL and return no row.
  - R2. WHEN every page holds a `check_runs` array, an empty one included, `checkRuns` shall return the rows of all pages, as before.
  - R3. IF a check-run page has no `check_runs` array, THEN the CI gate of `GitHubShipPath` shall treat that read as unreadable: no merge on it, a new read after the poll, and `[CI-GATE-TIMEOUT]` if reads stay unreadable to the deadline.
  - R4. docs/OPERATIONS.md (requiredChecks) and docs/ARCHITECTURE.md (`gh.ts`) shall each state (a) a missing, null or non-array `check_runs` fails the read with an error naming the page URL; (b) the read returns no row; (c) this card.
  - R5. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/infra/gh.test.ts` test `T0-CHECK-PAGE-COMPLETE acceptance 1`: after a full page 1, page 2 `{}`, `{"check_runs":null}`, `{"check_runs":"x"}` or `null` throws the R1 message; `{"check_runs":[]}` gives 100 rows. RED on 32ba64cd. [R1] [R2] [dod arm 2]
  - 2. `tests/infra/github-ship.test.ts` test `T0-CHECK-PAGE-COMPLETE acceptance 2`, CI timeout 0, required `job-0`: page 2 `{}` or `{"check_runs":null}` ends `ci-timeout` naming the page, with no `[CI-GATE-PASS]`, merge call or token; `{"check_runs":[]}` merges PR 42 once, with a token. RED on 32ba64cd. [R2] [R3] [dod arm 2]
  - 3. `tests/infra/exec-sync-tree.test.ts` `acceptance 4` answers `{"check_runs":[]}` in place of `[]`, its assertions unchanged. Every other DoD test passes unchanged, among them `T0-SHIP-THROW-SLOT-2 acceptance 1` (a failed read, then a green one, merges). [R2] [R3] [dod arm 2]
  - 4. Attempt evidence: each mutant under `hygiene`, applied alone, fails item 1 or 2. [R1] [R2]
  - 5. Reviewer-verified against the diff: R4 and R5. [R4] [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-QUEUE-MERGE-RECHECK]
budget: 45
tdd: true
diagnosis:
  root_cause: "On 32ba64cd gh.ts:179 reads a missing or null `check_runs` as an empty page, so the gate (github-ship.ts:637-669) passes on the earlier pages."
sweep: "`git grep check_runs src`: only gh.ts. The 26 test files that reach gh.ts or the ship path pass; only exec-sync-tree.test.ts read `[]` as a page."
forbid: [network]
non_goals:
  - "a row that is not a check-run object: as before, it stays pending or the gate throws, and nothing merges"
  - "50 full pages: the read returns 5,000 rows, as before"
hygiene: "Prototype: 44 lines. Mutants: no guard; missing as empty; null as empty; a non-array accepted; the rows so far returned; an empty array refused. No file is in the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md line 925. docs/ARCHITECTURE.md line 22."
---

# T0-CHECK-PAGE-COMPLETE

Issue: 1222

## Deliverable
A check-run read fails when a page has no `check_runs` array, so the ship gate waits instead of merging on a partial check set.

## Shared hunks
T0-RETAINED-PR-BASE and T0-QUEUE-MERGE-RECHECK run first; issue 1233 follows. Lines on 32ba64cd: gh.ts 174-180; gh.test.ts after 123; exec-sync-tree.test.ts 60; github-ship.test.ts after 245, where the earlier cards insert after 1120, 2034, 2070 and 2087 and change 2082; OPERATIONS.md 925, where they change 949 and 953; ARCHITECTURE.md 22, where they change 248.

## Size estimate
The issue caps the PR below 100 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. At the budget of 45, 54 lines remain for run records and any R3 repair. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/gh.test.ts tests/infra/github-ship.test.ts tests/infra/exec-sync-tree.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 32ba64cd items 1 and 2 fail.

## PR summary
### What
A check-run read now fails when a page has no `check_runs` array. The ship gate waits instead of merging on the earlier pages.
### Why / Intent
Issue 1222: `checkRuns` read a missing or null `check_runs` as an empty last page, so the gate judged a partial check set.
### How / Behaviour
`GhProbe.checkRuns` throws an error naming the page URL and returns no row. The CI gate already treats a throw as an unreadable read.
### System impact
Only `checkRuns` changes. The sentinels and the required checks stay the same.
CLI/API/state compatibility: Not applicable: no command, option, exit code, key or record changes.
Performance and resource lifetime: Not applicable: the same calls run.
Concurrency and locking: Not applicable: no lock changes.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: the `gh api` page output is now checked for an array.
Secrets and personal data: the error names the API URL only.
Dependency changes: Not applicable: none.
### Tests and review
gh.test.ts and github-ship.test.ts acceptance 1 and 2 cover each bad page and the valid empty page. One fixture now answers a valid page.
Failure cases: `{}`, a null, a string and a null page each fail; a good read after a failed one still merges.
Evidence and verification limits: the DoD passes on Windows, Node 22; CI runs the full suite.
### Risk
Low. A bad page now ends in `[CI-GATE-TIMEOUT]` instead of a merge.
Failure and detection: the timeout line names the page URL.
Rollback and state recovery: revert the commit; no state is written.
### Ownership
Card T0-CHECK-PAGE-COMPLETE, issue 1222.
### Docs
docs/OPERATIONS.md (requiredChecks), docs/ARCHITECTURE.md (`gh.ts`) and the changelog fragment.

## Attempt evidence
RED 34dc33b0: gh.test.ts acceptance 1 (no exception) and github-ship.test.ts acceptance 2 (merged, not ci-timeout) fail.

| Item | Proof | Result |
|---|---|---|
| 1 | gh.test.ts `T0-CHECK-PAGE-COMPLETE acceptance 1` | pass; RED on 34dc33b0 |
| 2 | github-ship.test.ts `T0-CHECK-PAGE-COMPLETE acceptance 2` | pass; RED on 34dc33b0 |
| 3 | exec-sync-tree.test.ts acceptance 4 and the rest of the DoD | pass |
| 4 | Guard sweep: M1 to M6 of `hygiene`, each alone, fail item 1 (M1-M3, M5, M6 also item 2); `?.` on a `null` page removed gives a TypeError, not the R1 message, and fails item 1 | pass |
| 5 | R4, R5: OPERATIONS.md, ARCHITECTURE.md, changelog fragment | for R3 |
| 6 | `npm run typecheck`, `check:tree` included, exit 0; DoD 470 and 192 tests, 0 fail | pass |
